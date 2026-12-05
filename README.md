# VentureLens – AI-Powered Business Survival & Decision Intelligence Engine

**Test Before You Invest.**

VentureLens is an AI-powered startup validation and business simulation platform designed to help entrepreneurs evaluate business ideas before investing real money.

It combines financial modelling, Monte Carlo simulation, business risk analysis and AI-powered decision support to help users understand potential business outcomes, identify financial risks and make informed decisions.

## Problem Statement

**PS-FIN-02 – FinTech & Business Innovation**

AI-Powered Startup Validation and Market Simulation Engine.

## Overview

Starting a business involves uncertainty. Entrepreneurs often make investment decisions based on assumptions about customer demand, pricing, operational costs and market conditions.

VentureLens transforms these assumptions into measurable business insights through financial calculations, scenario simulations and intelligent recommendations.

The platform aims to help entrepreneurs answer:

- Is my business financially viable?
- How much initial capital might I need?
- What is my break-even point?
- What happens if customer demand decreases?
- How will increasing operational costs affect profitability?
- What are the major risks to business survival?
- Which business decisions could improve financial performance?

## Key Features

### 1. Business Profile and Assumption Management
Create business profiles and configure financial and operational assumptions such as initial capital, selling price, expected demand and expenses.

### 2. Financial Intelligence
Evaluate important financial metrics, including:
- Monthly revenue
- Variable and fixed expenses
- Operating profit
- Profit margin
- Break-even point
- Required daily demand
- Cash flow

### 3. Monte Carlo Business Simulation
Explore multiple possible business outcomes by introducing uncertainty into important business assumptions such as demand, pricing and operating costs.

### 4. Business Survival Analysis
Understand financial sustainability through cash runway estimates, loss risk and potential cash depletion under different scenarios.

### 5. Failure Point Finder
Identify business conditions that may result in financial losses, including insufficient demand, high operating expenses and unfavourable pricing.

### 6. Scenario Comparison
Compare optimistic, baseline and pessimistic business scenarios to understand how changing assumptions affects financial outcomes.

### 7. Operational Risk Analysis
Evaluate operational constraints such as production capacity, inventory availability, supplier dependencies and delivery limitations where relevant data is available.

### 8. AI-Powered Business Decision Assistant
Use Google Gemini to interpret simulation results, explain potential risks and generate actionable business recommendations based on available business data.

### 9. Decision Optimization
Explore alternative business strategies and compare their potential financial impact.

### 10. Assumption Confidence Tracker
Distinguish between verified data, user estimates and system-generated assumptions to improve transparency in business validation.

## Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- CSS
- Recharts
- Lucide React
- Axios
- React Router

### Backend
- Java 21
- Spring Boot
- Maven
- REST APIs
- Spring Boot Validation

### AI Integration
- Google Gemini API

### Development Tools
- Visual Studio Code
- IntelliJ IDEA
- GitHub Desktop
- GitHub

*The technology list describes the project's development stack. Individual integrations and features should be considered complete only when implemented and tested.*

## Architecture

```text
                 USER
                  |
                  v
          REACT FRONTEND
                  |
             REST APIs
                  |
                  v
          BACKEND SERVICES
                  |
       +----------+----------+
       |          |          |
       v          v          v
   Financial   Simulation   Risk
   Analysis     Engine     Analysis
       |          |          |
       +----------+----------+
                  |
                  v
           SIMULATION RESULTS
                  |
                  v
            GEMINI AI
                  |
                  v
       BUSINESS RECOMMENDATIONS
                  |
                  v
           USER DASHBOARD
```

## Example Use Case: Cloud Kitchen

Consider an entrepreneur planning to launch a cloud kitchen.

The entrepreneur enters assumptions such as:

| Parameter | Example Value |
|---|---:|
| Initial Capital | ₹5,00,000 |
| Selling Price | ₹250 |
| Expected Daily Orders | 50 |
| Variable Cost per Order | ₹100 |
| Monthly Rent | ₹30,000 |
| Employee Expenses | ₹40,000 |
| Marketing Budget | ₹20,000 |
| Other Expenses | ₹10,000 |

VentureLens uses these inputs to calculate financial metrics and evaluate different possible business scenarios.

These values are illustrative assumptions, not verified market data or guaranteed business outcomes.

## Project Objective

Our goal is to build a decision-intelligence platform that helps entrepreneurs move beyond intuition and evaluate business ideas using measurable financial and operational insights.

VentureLens aims to make startup validation more transparent, accessible and data-driven.

## Getting Started

### Prerequisites

- Node.js and npm
- Java 21
- Maven
- Git

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend development server:

```text
http://localhost:5173
```

### Backend Setup

Open the backend project in IntelliJ IDEA and run the Spring Boot application.

Alternatively, from the backend directory:

```bash
mvn spring-boot:run
```

Backend server:

```text
http://localhost:8080
```

*The commands above assume the frontend and backend directories contain their corresponding runnable projects and that the backend is configured correctly.*

## Project Status

VentureLens is under active development.

The project is being developed as part of the Clash of Commits hackathon.

## Future Enhancements

- Advanced business survival modelling.
- Improved uncertainty and sensitivity analysis.
- More detailed operational simulations.
- AI-assisted strategy optimization.
- Downloadable business validation reports.
- Persistent simulation history.
- Expanded business categories and industry-specific models.

## Disclaimer

VentureLens provides scenario-based financial estimates and decision-support insights. Simulation results depend on the quality of user inputs and modelling assumptions.

The platform does not guarantee business success and should not replace professional financial, legal or business advice.

## Hackathon

**Clash of Commits**

**Problem Statement:** PS-FIN-02 – FinTech & Business Innovation

**Project:** VentureLens – AI-Powered Business Survival & Decision Intelligence Engine

---

**VentureLens – Test Before You Invest.**
