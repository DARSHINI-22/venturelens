import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import jwt from 'jsonwebtoken';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { db, ensureDemoWorkspace } from './server/db.ts';
import { DEFAULT_BUSINESS_INPUTS, DEFAULT_FIELD_CONFIDENCE } from './server/engine/defaults.ts';
import { computeFailurePoints } from './server/engine/failurePoints.ts';
import { calculateFinancialMetrics, sanitizeInputs } from './server/engine/financials.ts';
import { evaluateDecisionOptions } from './server/engine/optimizer.ts';
import { executeFullSimulation } from './server/engine/runner.ts';
import { generateScenarioComparison, type CustomScenarioConfig } from './server/engine/scenarios.ts';
import type {
  AiStructuredAnalysis,
  BusinessInputs,
  BusinessProfile,
  FieldConfidenceMap,
  FullSimulationBundle,
} from './server/engine/types.ts';
import { answerBusinessQuestion, generateStructuredBusinessAnalysis } from './server/gemini.ts';

dotenv.config();

const PORT = 3000;
const JWT_SECRET =
  process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 16
    ? process.env.JWT_SECRET
    : crypto.randomBytes(32).toString('hex');

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
    isDemo: boolean;
  };
}

function signToken(user: { id: string; email: string; name: string; isDemo: boolean }): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: '24h' });
}

function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  try {
    const payload = jwt.verify(token, JWT_SECRET) as {
      id: string;
      email: string;
      name: string;
      isDemo: boolean;
    };
    const dbUser = db
      .prepare('SELECT id, email, name, is_demo FROM users WHERE id = ?')
      .get(payload.id) as { id: string; email: string; name: string; is_demo: number } | undefined;
    if (!dbUser) {
      res.status(401).json({ error: 'Session user no longer exists.' });
      return;
    }
    req.user = {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      isDemo: Boolean(dbUser.is_demo),
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

function getOwnedBusiness(businessId: string, userId: string): BusinessProfile | null {
  const row = db
    .prepare(
      `SELECT id, user_id, name, category, description, location, business_model, stage, target_segment, created_at, updated_at
       FROM businesses WHERE id = ? AND user_id = ?`
    )
    .get(businessId, userId) as
    | {
        id: string;
        user_id: string;
        name: string;
        category: string;
        description: string;
        location: string;
        business_model: string;
        stage: string;
        target_segment: string;
        created_at: string;
        updated_at: string;
      }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    category: row.category,
    description: row.description,
    location: row.location,
    businessModel: row.business_model,
    stage: row.stage,
    targetSegment: row.target_segment,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function startServer() {
  // Seed demo workspace safely on boot
  ensureDemoWorkspace();

  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'venturelens-api' });
  });

  // ---------------- AUTH ROUTES ----------------
  app.post('/api/auth/register', async (req, res) => {
    try {
      const name = String(req.body?.name ?? '').trim();
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');

      if (!name || name.length < 2) {
        res.status(400).json({ error: 'Please provide your full name (at least 2 characters).' });
        return;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (password.length < 8) {
        res.status(400).json({ error: 'Password must be at least 8 characters long.' });
        return;
      }

      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const userId = crypto.randomUUID();
      const passwordHash = await bcrypt.hash(password, 10);
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO users (id, name, email, password_hash, default_currency, default_iterations, is_demo, created_at)
         VALUES (?, ?, ?, ?, 'USD', 5000, 0, ?)`
      ).run(userId, name, email, passwordHash, now);

      const userPayload = { id: userId, email, name, isDemo: false };
      const token = signToken(userPayload);

      res.status(201).json({
        token,
        user: {
          ...userPayload,
          defaultCurrency: 'USD',
          defaultIterations: 5000,
          createdAt: now,
        },
      });
    } catch (err) {
      console.error('Register error:', err);
      res.status(500).json({ error: 'Unable to create account.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');

      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const row = db
        .prepare(
          'SELECT id, name, email, password_hash, default_currency, default_iterations, is_demo, created_at FROM users WHERE email = ?'
        )
        .get(email) as
        | {
            id: string;
            name: string;
            email: string;
            password_hash: string;
            default_currency: string;
            default_iterations: number;
            is_demo: number;
            created_at: string;
          }
        | undefined;

      if (!row || !(await bcrypt.compare(password, row.password_hash))) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const userPayload = {
        id: row.id,
        email: row.email,
        name: row.name,
        isDemo: Boolean(row.is_demo),
      };
      const token = signToken(userPayload);

      res.json({
        token,
        user: {
          ...userPayload,
          defaultCurrency: row.default_currency,
          defaultIterations: row.default_iterations,
          createdAt: row.created_at,
        },
      });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Unable to sign in.' });
    }
  });

  app.post('/api/auth/demo', (_req, res) => {
    try {
      const demoId = ensureDemoWorkspace();
      const row = db
        .prepare(
          'SELECT id, name, email, default_currency, default_iterations, is_demo, created_at FROM users WHERE id = ?'
        )
        .get(demoId) as {
        id: string;
        name: string;
        email: string;
        default_currency: string;
        default_iterations: number;
        is_demo: number;
        created_at: string;
      };

      const userPayload = {
        id: row.id,
        email: row.email,
        name: row.name,
        isDemo: true,
      };
      const token = signToken(userPayload);

      res.json({
        token,
        user: {
          ...userPayload,
          defaultCurrency: row.default_currency,
          defaultIterations: row.default_iterations,
          createdAt: row.created_at,
        },
      });
    } catch (err) {
      console.error('Demo session error:', err);
      res.status(500).json({ error: 'Unable to open demo workspace.' });
    }
  });

  app.get('/api/auth/me', authenticate, (req: AuthenticatedRequest, res) => {
    const row = db
      .prepare(
        'SELECT id, name, email, default_currency, default_iterations, is_demo, created_at FROM users WHERE id = ?'
      )
      .get(req.user!.id) as {
      id: string;
      name: string;
      email: string;
      default_currency: string;
      default_iterations: number;
      is_demo: number;
      created_at: string;
    };
    res.json({
      user: {
        id: row.id,
        email: row.email,
        name: row.name,
        isDemo: Boolean(row.is_demo),
        defaultCurrency: row.default_currency,
        defaultIterations: row.default_iterations,
        createdAt: row.created_at,
      },
    });
  });

  app.patch('/api/settings/profile', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      const name = req.body?.name ? String(req.body.name).trim() : undefined;
      const defaultIterations = req.body?.defaultIterations
        ? Number(req.body.defaultIterations)
        : undefined;
      const newPassword = req.body?.newPassword ? String(req.body.newPassword) : undefined;

      if (name && name.length >= 2) {
        db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, req.user!.id);
      }
      if (defaultIterations && [1000, 5000, 10000, 20000].includes(defaultIterations)) {
        db.prepare('UPDATE users SET default_iterations = ? WHERE id = ?').run(
          defaultIterations,
          req.user!.id
        );
      }
      if (newPassword) {
        if (newPassword.length < 8) {
          res.status(400).json({ error: 'New password must be at least 8 characters.' });
          return;
        }
        const hash = await bcrypt.hash(newPassword, 10);
        db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, req.user!.id);
      }

      const updated = db
        .prepare(
          'SELECT id, name, email, default_currency, default_iterations, is_demo, created_at FROM users WHERE id = ?'
        )
        .get(req.user!.id) as {
        id: string;
        name: string;
        email: string;
        default_currency: string;
        default_iterations: number;
        is_demo: number;
        created_at: string;
      };

      res.json({
        user: {
          id: updated.id,
          email: updated.email,
          name: updated.name,
          isDemo: Boolean(updated.is_demo),
          defaultCurrency: updated.default_currency,
          defaultIterations: updated.default_iterations,
          createdAt: updated.created_at,
        },
      });
    } catch (err) {
      console.error('Settings update error:', err);
      res.status(500).json({ error: 'Unable to update settings.' });
    }
  });

  // ---------------- BUSINESS PROFILES ----------------
  app.get('/api/businesses', authenticate, (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare(
        `SELECT id, user_id, name, category, description, location, business_model, stage, target_segment, created_at, updated_at
         FROM businesses WHERE user_id = ? ORDER BY updated_at DESC`
      )
      .all(req.user!.id) as Array<{
      id: string;
      user_id: string;
      name: string;
      category: string;
      description: string;
      location: string;
      business_model: string;
      stage: string;
      target_segment: string;
      created_at: string;
      updated_at: string;
    }>;

    const businesses = rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      name: r.name,
      category: r.category,
      description: r.description,
      location: r.location,
      businessModel: r.business_model,
      stage: r.stage,
      targetSegment: r.target_segment,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
    res.json({ businesses });
  });

  app.post('/api/businesses', authenticate, (req: AuthenticatedRequest, res) => {
    try {
      const name = String(req.body?.name ?? '').trim();
      const category = String(req.body?.category ?? '').trim() || 'SaaS & Software';
      const description = String(req.body?.description ?? '').trim();
      const location = String(req.body?.location ?? '').trim() || 'United States';
      const businessModel = String(req.body?.businessModel ?? '').trim() || 'Direct-to-Consumer';
      const stage = String(req.body?.stage ?? '').trim() || 'Pre-Launch';
      const targetSegment = String(req.body?.targetSegment ?? '').trim() || 'Small Businesses';

      if (!name || name.length < 2) {
        res.status(400).json({ error: 'Business name is required (at least 2 characters).' });
        return;
      }

      const id = crypto.randomUUID();
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO businesses (id, user_id, name, category, description, location, business_model, stage, target_segment, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        req.user!.id,
        name,
        category,
        description || `${name} financial validation model.`,
        location,
        businessModel,
        stage,
        targetSegment,
        now,
        now
      );

      const userRow = db
        .prepare('SELECT default_iterations FROM users WHERE id = ?')
        .get(req.user!.id) as { default_iterations: number } | undefined;

      const initialInputs: BusinessInputs = {
        ...DEFAULT_BUSINESS_INPUTS,
        iterations: userRow?.default_iterations ?? 5000,
      };

      db.prepare(
        `INSERT INTO assumptions (id, business_id, inputs_json, confidence_json, updated_at)
         VALUES (?, ?, ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        id,
        JSON.stringify(initialInputs),
        JSON.stringify(DEFAULT_FIELD_CONFIDENCE),
        now
      );

      db.prepare(
        `INSERT INTO notifications (id, user_id, title, message, severity, is_read, created_at)
         VALUES (?, ?, ?, ?, 'info', 0, ?)`
      ).run(
        crypto.randomUUID(),
        req.user!.id,
        'Business Profile Created',
        `${name} has been initialized with baseline operational assumptions. Configure your numbers and run a simulation.`,
        now
      );

      const business = getOwnedBusiness(id, req.user!.id);
      res.status(201).json({ business });
    } catch (err) {
      console.error('Create business error:', err);
      res.status(500).json({ error: 'Unable to create business profile.' });
    }
  });

  app.put('/api/businesses/:id', authenticate, (req: AuthenticatedRequest, res) => {
    const biz = getOwnedBusiness(req.params.id, req.user!.id);
    if (!biz) {
      res.status(404).json({ error: 'Business profile not found.' });
      return;
    }

    const name = String(req.body?.name ?? biz.name).trim();
    const category = String(req.body?.category ?? biz.category).trim();
    const description = String(req.body?.description ?? biz.description).trim();
    const location = String(req.body?.location ?? biz.location).trim();
    const businessModel = String(req.body?.businessModel ?? biz.businessModel).trim();
    const stage = String(req.body?.stage ?? biz.stage).trim();
    const targetSegment = String(req.body?.targetSegment ?? biz.targetSegment).trim();
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE businesses
       SET name = ?, category = ?, description = ?, location = ?, business_model = ?, stage = ?, target_segment = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`
    ).run(
      name,
      category,
      description,
      location,
      businessModel,
      stage,
      targetSegment,
      now,
      biz.id,
      req.user!.id
    );

    res.json({ business: getOwnedBusiness(biz.id, req.user!.id) });
  });

  app.delete('/api/businesses/:id', authenticate, (req: AuthenticatedRequest, res) => {
    const biz = getOwnedBusiness(req.params.id, req.user!.id);
    if (!biz) {
      res.status(404).json({ error: 'Business profile not found.' });
      return;
    }
    db.prepare('DELETE FROM businesses WHERE id = ? AND user_id = ?').run(biz.id, req.user!.id);
    res.json({ deleted: true });
  });

  // ---------------- ASSUMPTIONS ----------------
  app.get('/api/businesses/:id/assumptions', authenticate, (req: AuthenticatedRequest, res) => {
    const biz = getOwnedBusiness(req.params.id, req.user!.id);
    if (!biz) {
      res.status(404).json({ error: 'Business profile not found.' });
      return;
    }

    const row = db
      .prepare('SELECT inputs_json, confidence_json, updated_at FROM assumptions WHERE business_id = ?')
      .get(biz.id) as { inputs_json: string; confidence_json: string; updated_at: string } | undefined;

    if (!row) {
      res.json({
        inputs: DEFAULT_BUSINESS_INPUTS,
        confidence: DEFAULT_FIELD_CONFIDENCE,
        updatedAt: biz.updatedAt,
      });
      return;
    }

    res.json({
      inputs: sanitizeInputs(JSON.parse(row.inputs_json)),
      confidence: { ...DEFAULT_FIELD_CONFIDENCE, ...JSON.parse(row.confidence_json) },
      updatedAt: row.updated_at,
    });
  });

  app.put('/api/businesses/:id/assumptions', authenticate, (req: AuthenticatedRequest, res) => {
    const biz = getOwnedBusiness(req.params.id, req.user!.id);
    if (!biz) {
      res.status(404).json({ error: 'Business profile not found.' });
      return;
    }

    const cleanInputs = sanitizeInputs(req.body?.inputs ?? {});
    const confidence: FieldConfidenceMap = {
      ...DEFAULT_FIELD_CONFIDENCE,
      ...(req.body?.confidence ?? {}),
    };
    const now = new Date().toISOString();

    const existing = db
      .prepare('SELECT id FROM assumptions WHERE business_id = ?')
      .get(biz.id);

    if (existing) {
      db.prepare(
        'UPDATE assumptions SET inputs_json = ?, confidence_json = ?, updated_at = ? WHERE business_id = ?'
      ).run(JSON.stringify(cleanInputs), JSON.stringify(confidence), now, biz.id);
    } else {
      db.prepare(
        'INSERT INTO assumptions (id, business_id, inputs_json, confidence_json, updated_at) VALUES (?, ?, ?, ?, ?)'
      ).run(crypto.randomUUID(), biz.id, JSON.stringify(cleanInputs), JSON.stringify(confidence), now);
    }

    db.prepare('UPDATE businesses SET updated_at = ? WHERE id = ?').run(now, biz.id);
    const previewFinancials = calculateFinancialMetrics(cleanInputs);

    res.json({
      inputs: cleanInputs,
      confidence,
      updatedAt: now,
      previewFinancials,
    });
  });

  // ---------------- SIMULATIONS & ENGINES ----------------
  app.post('/api/businesses/:id/simulate', authenticate, (req: AuthenticatedRequest, res) => {
    try {
      const biz = getOwnedBusiness(req.params.id, req.user!.id);
      if (!biz) {
        res.status(404).json({ error: 'Business profile not found.' });
        return;
      }

      const row = db
        .prepare('SELECT inputs_json, confidence_json FROM assumptions WHERE business_id = ?')
        .get(biz.id) as { inputs_json: string; confidence_json: string } | undefined;

      const storedInputs = row ? JSON.parse(row.inputs_json) : DEFAULT_BUSINESS_INPUTS;
      const storedConfidence = row
        ? { ...DEFAULT_FIELD_CONFIDENCE, ...JSON.parse(row.confidence_json) }
        : DEFAULT_FIELD_CONFIDENCE;

      // Allow simulation config overrides in the run payload and persist them
      const mergedInputs = sanitizeInputs({
        ...storedInputs,
        ...(req.body?.inputsOverride ?? {}),
      });
      const confidence: FieldConfidenceMap = {
        ...storedConfidence,
        ...(req.body?.confidenceOverride ?? {}),
      };

      const now = new Date().toISOString();
      if (row) {
        db.prepare(
          'UPDATE assumptions SET inputs_json = ?, confidence_json = ?, updated_at = ? WHERE business_id = ?'
        ).run(JSON.stringify(mergedInputs), JSON.stringify(confidence), now, biz.id);
      }

      const simName =
        String(req.body?.name ?? '').trim() ||
        `${biz.name} (${mergedInputs.iterations.toLocaleString()} trials · ${mergedInputs.simulationDurationMonths}M)`;

      const bundle = executeFullSimulation({
        id: crypto.randomUUID(),
        businessId: biz.id,
        userId: req.user!.id,
        name: simName,
        inputs: mergedInputs,
        confidence,
        customScenarios: Array.isArray(req.body?.customScenarios) ? req.body.customScenarios : [],
      });

      db.prepare(
        `INSERT INTO simulations (id, business_id, user_id, name, seed, iterations, duration_months, bundle_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        bundle.id,
        biz.id,
        req.user!.id,
        bundle.name,
        bundle.seed,
        bundle.iterations,
        bundle.durationMonths,
        JSON.stringify(bundle),
        bundle.createdAt
      );

      db.prepare(
        `INSERT INTO notifications (id, user_id, title, message, severity, is_read, created_at)
         VALUES (?, ?, ?, ?, ?, 0, ?)`
      ).run(
        crypto.randomUUID(),
        req.user!.id,
        `${bundle.survival.classification}`,
        `${biz.name}: ${bundle.monteCarlo.survivalProbability}% survival probability across ${bundle.iterations.toLocaleString()} iterations.`,
        bundle.survival.survivalProbability >= 75
          ? 'info'
          : bundle.survival.survivalProbability >= 45
          ? 'warning'
          : 'critical',
        now
      );

      res.status(201).json({ simulation: bundle });
    } catch (err) {
      console.error('Simulation error:', err);
      res.status(500).json({ error: 'Simulation execution failed.' });
    }
  });

  app.get('/api/businesses/:id/simulations', authenticate, (req: AuthenticatedRequest, res) => {
    const biz = getOwnedBusiness(req.params.id, req.user!.id);
    if (!biz) {
      res.status(404).json({ error: 'Business profile not found.' });
      return;
    }

    const rows = db
      .prepare(
        'SELECT bundle_json FROM simulations WHERE business_id = ? AND user_id = ? ORDER BY created_at DESC'
      )
      .all(biz.id, req.user!.id) as Array<{ bundle_json: string }>;

    const simulations = rows.map((r) => JSON.parse(r.bundle_json) as FullSimulationBundle);
    res.json({ simulations });
  });

  app.get('/api/simulations', authenticate, (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare(
        `SELECT s.bundle_json, b.name as business_name
         FROM simulations s
         JOIN businesses b ON b.id = s.business_id
         WHERE s.user_id = ?
         ORDER BY s.created_at DESC`
      )
      .all(req.user!.id) as Array<{ bundle_json: string; business_name: string }>;

    const reports = rows.map((r) => ({
      businessName: r.business_name,
      simulation: JSON.parse(r.bundle_json) as FullSimulationBundle,
    }));
    res.json({ reports });
  });

  app.delete('/api/simulations/:simId', authenticate, (req: AuthenticatedRequest, res) => {
    const result = db
      .prepare('DELETE FROM simulations WHERE id = ? AND user_id = ?')
      .run(req.params.simId, req.user!.id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Simulation report not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  // Live Failure-Point What-If Sensitivity endpoint (server-side calculation)
  app.post('/api/businesses/:id/sensitivity', authenticate, (req: AuthenticatedRequest, res) => {
    const biz = getOwnedBusiness(req.params.id, req.user!.id);
    if (!biz) {
      res.status(404).json({ error: 'Business profile not found.' });
      return;
    }
    const cleanInputs = sanitizeInputs(req.body?.inputs ?? DEFAULT_BUSINESS_INPUTS);
    const financials = calculateFinancialMetrics(cleanInputs);
    const failurePoints = computeFailurePoints(cleanInputs);
    res.json({ financials, failurePoints });
  });

  // Custom Scenario Comparison endpoint
  app.post('/api/businesses/:id/scenarios/custom', authenticate, (req: AuthenticatedRequest, res) => {
    const biz = getOwnedBusiness(req.params.id, req.user!.id);
    if (!biz) {
      res.status(404).json({ error: 'Business profile not found.' });
      return;
    }
    const row = db
      .prepare('SELECT inputs_json FROM assumptions WHERE business_id = ?')
      .get(biz.id) as { inputs_json: string } | undefined;
    const baseInputs = sanitizeInputs(row ? JSON.parse(row.inputs_json) : DEFAULT_BUSINESS_INPUTS);
    const customList = Array.isArray(req.body?.customScenarios)
      ? (req.body.customScenarios as CustomScenarioConfig[])
      : [];
    const scenarios = generateScenarioComparison(baseInputs, customList);
    res.json({ scenarios });
  });

  // Decision Optimizer endpoint
  app.post('/api/businesses/:id/optimize', authenticate, (req: AuthenticatedRequest, res) => {
    const biz = getOwnedBusiness(req.params.id, req.user!.id);
    if (!biz) {
      res.status(404).json({ error: 'Business profile not found.' });
      return;
    }

    const row = db
      .prepare('SELECT inputs_json FROM assumptions WHERE business_id = ?')
      .get(biz.id) as { inputs_json: string } | undefined;
    const baseInputs = sanitizeInputs(
      req.body?.inputs ?? (row ? JSON.parse(row.inputs_json) : DEFAULT_BUSINESS_INPUTS)
    );
    const objective =
      req.body?.objective === 'profit' || req.body?.objective === 'runway'
        ? req.body.objective
        : 'survival';

    const customOption = req.body?.customOption;
    const results = evaluateDecisionOptions(baseInputs, customOption, objective);
    res.json({ objective, results });
  });

  // ---------------- GEMINI AI ASSISTANT ROUTES ----------------
  app.get('/api/businesses/:id/ai', authenticate, (req: AuthenticatedRequest, res) => {
    const biz = getOwnedBusiness(req.params.id, req.user!.id);
    if (!biz) {
      res.status(404).json({ error: 'Business profile not found.' });
      return;
    }

    const analysisRow = db
      .prepare(
        `SELECT analysis_json, simulation_id FROM ai_analyses
         WHERE business_id = ? AND user_id = ?
         ORDER BY created_at DESC LIMIT 1`
      )
      .get(biz.id, req.user!.id) as { analysis_json: string; simulation_id: string } | undefined;

    const chatRows = db
      .prepare(
        `SELECT id, role, content, created_at FROM ai_chats
         WHERE business_id = ? AND user_id = ?
         ORDER BY created_at ASC`
      )
      .all(biz.id, req.user!.id) as Array<{
      id: string;
      role: string;
      content: string;
      created_at: string;
    }>;

    res.json({
      analysis: analysisRow ? (JSON.parse(analysisRow.analysis_json) as AiStructuredAnalysis) : null,
      simulationId: analysisRow?.simulation_id ?? null,
      chats: chatRows.map((c) => ({
        id: c.id,
        role: c.role,
        content: c.content,
        createdAt: c.created_at,
      })),
    });
  });

  app.post('/api/businesses/:id/ai/analyze', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      const biz = getOwnedBusiness(req.params.id, req.user!.id);
      if (!biz) {
        res.status(404).json({ error: 'Business profile not found.' });
        return;
      }

      const simId = req.body?.simulationId ? String(req.body.simulationId) : null;
      const simRow = simId
        ? (db
            .prepare(
              'SELECT id, bundle_json FROM simulations WHERE id = ? AND business_id = ? AND user_id = ?'
            )
            .get(simId, biz.id, req.user!.id) as { id: string; bundle_json: string } | undefined)
        : (db
            .prepare(
              'SELECT id, bundle_json FROM simulations WHERE business_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT 1'
            )
            .get(biz.id, req.user!.id) as { id: string; bundle_json: string } | undefined);

      if (!simRow) {
        res.status(400).json({
          error: 'Please run at least one simulation for this business before generating AI analysis.',
        });
        return;
      }

      const sim = JSON.parse(simRow.bundle_json) as FullSimulationBundle;
      const analysis = await generateStructuredBusinessAnalysis(biz, sim);

      db.prepare(
        `INSERT INTO ai_analyses (id, simulation_id, business_id, user_id, analysis_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        sim.id,
        biz.id,
        req.user!.id,
        JSON.stringify(analysis),
        analysis.generatedAt
      );

      res.json({ analysis, simulationId: sim.id });
    } catch (err: unknown) {
      console.error('Gemini analyze error:', err);
      const message = err instanceof Error ? err.message : 'AI analysis request failed.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/businesses/:id/ai/chat', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      const biz = getOwnedBusiness(req.params.id, req.user!.id);
      if (!biz) {
        res.status(404).json({ error: 'Business profile not found.' });
        return;
      }

      const question = String(req.body?.question ?? '').trim();
      if (!question) {
        res.status(400).json({ error: 'Please enter a question.' });
        return;
      }

      const simRow = db
        .prepare(
          'SELECT bundle_json FROM simulations WHERE business_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT 1'
        )
        .get(biz.id, req.user!.id) as { bundle_json: string } | undefined;

      if (!simRow) {
        res.status(400).json({
          error: 'Run a simulation first so the AI advisor can ground answers in your actual metrics.',
        });
        return;
      }

      const sim = JSON.parse(simRow.bundle_json) as FullSimulationBundle;
      const historyRows = db
        .prepare(
          'SELECT role, content FROM ai_chats WHERE business_id = ? AND user_id = ? ORDER BY created_at ASC'
        )
        .all(biz.id, req.user!.id) as Array<{ role: string; content: string }>;

      const { answer, modelUsed } = await answerBusinessQuestion({
        business: biz,
        sim,
        history: historyRows,
        question,
      });

      const userMsgId = crypto.randomUUID();
      const aiMsgId = crypto.randomUUID();
      const t1 = new Date().toISOString();
      const t2 = new Date(Date.now() + 10).toISOString();

      db.prepare(
        'INSERT INTO ai_chats (id, business_id, user_id, role, content, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(userMsgId, biz.id, req.user!.id, 'user', question, t1);

      db.prepare(
        'INSERT INTO ai_chats (id, business_id, user_id, role, content, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(aiMsgId, biz.id, req.user!.id, 'assistant', answer, t2);

      res.json({
        userMessage: { id: userMsgId, role: 'user', content: question, createdAt: t1 },
        assistantMessage: { id: aiMsgId, role: 'assistant', content: answer, createdAt: t2 },
        modelUsed,
      });
    } catch (err: unknown) {
      console.error('Gemini chat error:', err);
      const message = err instanceof Error ? err.message : 'AI chat request failed.';
      res.status(502).json({ error: message });
    }
  });

  app.delete('/api/businesses/:id/ai/chat', authenticate, (req: AuthenticatedRequest, res) => {
    const biz = getOwnedBusiness(req.params.id, req.user!.id);
    if (!biz) {
      res.status(404).json({ error: 'Business profile not found.' });
      return;
    }
    db.prepare('DELETE FROM ai_chats WHERE business_id = ? AND user_id = ?').run(
      biz.id,
      req.user!.id
    );
    res.json({ cleared: true });
  });

  // ---------------- NOTIFICATIONS ----------------
  app.get('/api/notifications', authenticate, (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare(
        'SELECT id, title, message, severity, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20'
      )
      .all(req.user!.id) as Array<{
      id: string;
      title: string;
      message: string;
      severity: string;
      is_read: number;
      created_at: string;
    }>;
    res.json({
      notifications: rows.map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        severity: n.severity,
        isRead: Boolean(n.is_read),
        createdAt: n.created_at,
      })),
    });
  });

  app.post('/api/notifications/read-all', authenticate, (req: AuthenticatedRequest, res) => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user!.id);
    res.json({ ok: true });
  });

  // ---------------- VITE / STATIC SERVING ----------------
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VentureLens server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
