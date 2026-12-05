import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_BUSINESS_INPUTS, DEFAULT_FIELD_CONFIDENCE } from './engine/defaults.ts';
import { executeFullSimulation } from './engine/runner.ts';
import type { BusinessInputs } from './engine/types.ts';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'venturelens.db');
export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    default_currency TEXT NOT NULL DEFAULT 'USD',
    default_iterations INTEGER NOT NULL DEFAULT 5000,
    is_demo INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS businesses (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    location TEXT NOT NULL,
    business_model TEXT NOT NULL,
    stage TEXT NOT NULL,
    target_segment TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS assumptions (
    id TEXT PRIMARY KEY,
    business_id TEXT UNIQUE NOT NULL,
    inputs_json TEXT NOT NULL,
    confidence_json TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS simulations (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    seed INTEGER NOT NULL,
    iterations INTEGER NOT NULL,
    duration_months INTEGER NOT NULL,
    bundle_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS ai_analyses (
    id TEXT PRIMARY KEY,
    simulation_id TEXT NOT NULL,
    business_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    analysis_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (simulation_id) REFERENCES simulations(id) ON DELETE CASCADE,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS ai_chats (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    severity TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

export function ensureDemoWorkspace(): string {
  const existing = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get('demo@venturelens.app') as { id: string } | undefined;

  if (existing) return existing.id;

  const userId = 'demo-user-venturelens';
  const now = new Date().toISOString();
  // Demo user is only accessed through explicit /api/auth/demo endpoint, hashed random password
  const randomSecret = crypto.randomBytes(24).toString('hex');
  const hash = bcrypt.hashSync(randomSecret, 10);

  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, default_currency, default_iterations, is_demo, created_at)
     VALUES (?, ?, ?, ?, 'USD', 5000, 1, ?)`
  ).run(userId, 'Alex Mercer (Demo)', 'demo@venturelens.app', hash, now);

  // Seed Business 1: Specialty Coffee & Bakery DTC + Cafe
  const biz1Id = 'demo-biz-roastcraft';
  db.prepare(
    `INSERT INTO businesses (id, user_id, name, category, description, location, business_model, stage, target_segment, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    biz1Id,
    userId,
    'RoastCraft Micro-Roastery',
    'Food & Beverage',
    'Small-batch specialty coffee subscription and neighborhood espresso counter targeting morning commuters and remote professionals.',
    'Austin, TX',
    'Direct-to-Consumer & Retail',
    'Pre-Launch Validation',
    'Urban professionals aged 24-42',
    now,
    now
  );

  const biz1Inputs: BusinessInputs = {
    ...DEFAULT_BUSINESS_INPUTS,
    initialCapital: 68000,
    additionalFunding: 12000,
    emergencyReserve: 10000,
    sellingPrice: 36,
    expectedDailyOrders: 34,
    monthlyGrowthRate: 0.04,
    averageOrderValue: 36,
    rawMaterialCost: 11.2,
    packagingCost: 2.1,
    deliveryCost: 3.4,
    paymentProcessingFee: 1.15,
    otherVariableCost: 0.65,
    monthlyRent: 3600,
    employeeSalaries: 7400,
    marketingExpenses: 2200,
    dailyProductionCapacity: 46,
    maxDeliveryCapacity: 40,
    inventoryUnitsAvailable: 380,
    supplierLeadTimeDays: 7,
  };

  db.prepare(
    `INSERT INTO assumptions (id, business_id, inputs_json, confidence_json, updated_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(
    crypto.randomUUID(),
    biz1Id,
    JSON.stringify(biz1Inputs),
    JSON.stringify(DEFAULT_FIELD_CONFIDENCE),
    now
  );

  const sim1 = executeFullSimulation({
    id: crypto.randomUUID(),
    businessId: biz1Id,
    userId,
    name: 'Baseline Launch Stress Test (12M)',
    inputs: biz1Inputs,
    confidence: DEFAULT_FIELD_CONFIDENCE,
  });

  db.prepare(
    `INSERT INTO simulations (id, business_id, user_id, name, seed, iterations, duration_months, bundle_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    sim1.id,
    biz1Id,
    userId,
    sim1.name,
    sim1.seed,
    sim1.iterations,
    sim1.durationMonths,
    JSON.stringify(sim1),
    now
  );

  // Seed Business 2: Urban Logistics Courier (constrained margins)
  const biz2Id = 'demo-biz-velodispatch';
  db.prepare(
    `INSERT INTO businesses (id, user_id, name, category, description, location, business_model, stage, target_segment, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    biz2Id,
    userId,
    'VeloDispatch Local Logistics',
    'Logistics & Delivery',
    'Same-day electric cargo courier service for independent pharmacies and boutique grocers.',
    'Chicago, IL',
    'B2B Per-Delivery Contract',
    'Early Pilot',
    'Independent pharmacies & specialty grocers',
    now,
    now
  );

  const biz2Inputs: BusinessInputs = {
    ...DEFAULT_BUSINESS_INPUTS,
    initialCapital: 38000,
    additionalFunding: 5000,
    emergencyReserve: 8000,
    sellingPrice: 19.5,
    expectedDailyOrders: 48,
    monthlyGrowthRate: 0.03,
    averageOrderValue: 19.5,
    operatingDaysPerMonth: 26,
    rawMaterialCost: 1.5,
    packagingCost: 0.8,
    deliveryCost: 6.8,
    paymentProcessingFee: 0.65,
    otherVariableCost: 1.25,
    monthlyRent: 2100,
    employeeSalaries: 8600,
    utilities: 950,
    marketingExpenses: 1400,
    softwareSubscriptions: 620,
    otherFixedExpenses: 850,
    dailyProductionCapacity: 55,
    availableEmployees: 3,
    ordersPerEmployeePerDay: 14,
    inventoryUnitsAvailable: 600,
    supplierLeadTimeDays: 4,
    maxDeliveryCapacity: 42,
    demandVolatility: 0.25,
    costVolatility: 0.14,
    randomSeed: 77412,
  };

  db.prepare(
    `INSERT INTO assumptions (id, business_id, inputs_json, confidence_json, updated_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(
    crypto.randomUUID(),
    biz2Id,
    JSON.stringify(biz2Inputs),
    JSON.stringify(DEFAULT_FIELD_CONFIDENCE),
    now
  );

  const sim2 = executeFullSimulation({
    id: crypto.randomUUID(),
    businessId: biz2Id,
    userId,
    name: 'Pilot Fleet Capacity Audit (12M)',
    inputs: biz2Inputs,
    confidence: DEFAULT_FIELD_CONFIDENCE,
  });

  db.prepare(
    `INSERT INTO simulations (id, business_id, user_id, name, seed, iterations, duration_months, bundle_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    sim2.id,
    biz2Id,
    userId,
    sim2.name,
    sim2.seed,
    sim2.iterations,
    sim2.durationMonths,
    JSON.stringify(sim2),
    now
  );

  db.prepare(
    `INSERT INTO notifications (id, user_id, title, message, severity, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?)`
  ).run(
    crypto.randomUUID(),
    userId,
    'Simulation Baseline Ready',
    `RoastCraft Micro-Roastery baseline simulation completed (${sim1.monteCarlo.survivalProbability}% survival probability).`,
    sim1.monteCarlo.survivalProbability >= 75 ? 'info' : 'warning',
    now
  );

  if (sim2.bottlenecks.mostRestrictiveBottleneck) {
    db.prepare(
      `INSERT INTO notifications (id, user_id, title, message, severity, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, 0, ?)`
    ).run(
      crypto.randomUUID(),
      userId,
      'Operational Bottleneck Detected',
      `VeloDispatch Local Logistics: ${sim2.bottlenecks.mostRestrictiveBottleneck.type} limits throughput.`,
      'warning',
      now
    );
  }

  return userId;
}
