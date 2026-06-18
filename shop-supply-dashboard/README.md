

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3002](http://localhost:3002) http://mypen2nbte060:3002/ live server



## Database Configuration

Credentials are pre-filled in `.env.local` 

```env
DB_SERVER=MYPENM0LSQLV2D\INST3
DB_NAME=RTDF
DB_USER=merit
DB_PASSWORD=Merit2015
```

To change credentials, edit `.env.local`. Never commit this file to Git (already in `.gitignore`).

---

## Stored Procedures Called

| API Route | Stored Procedure | Used for |
|---|---|---|
| `GET /api/dashboard` | `[PartOrderSystem].[dbo].[Proc_PHN_SS_GetWithdrawalByGranularity]` | Q1 Supply Cost Trend |
| `GET /api/dashboard` | `[PartOrderSystem].[dbo].[Proc_PHN_SS_GetCMSConsumptionByGranularity]` | Q2, Q3, Q4 |
| `GET /api/workcells` | Direct SQL on `[TChemicalMS].[dbo]` | Workcell dropdown |



---

## Project Structure

```
shop-supply-dashboard/
├── .env.local                         ← DB credentials (pre-filled)
├── app/
│   ├── layout.tsx                     ← Root layout
│   ├── globals.css                    ← Full design system CSS
│   ├── page.tsx                       ← Main dashboard (4 preview charts + KPIs)
│   ├── chart/
│   │   └── page.tsx                   ← Detail page /chart?q=1..4
│   └── api/
│       ├── dashboard/route.ts         ← GET /api/dashboard
│       └── workcells/route.ts         ← GET /api/workcells
├── components/
│   ├── ChartCard.tsx                  ← Card with header, stat pills, View Details btn
│   ├── StatPill.tsx                   ← Compact stat badge
│   ├── Q1Chart.tsx                    ← Supply Cost Trend (bar)
│   ├── Q2Chart.tsx                    ← Machine vs Part Number (stacked bar)
│   ├── Q3Chart.tsx                    ← Output vs Consumption (dual-axis)
│   └── Q4Chart.tsx                    ← Operator Usage (horizontal/vertical bar)
├── lib/
│   ├── db.ts                          ← SQL Server connection pool (mssql)
│   ├── serverData.ts                  ← All SQL query logic, mirrors C# mappers
│   ├── exportData.ts                  ← CSV export for all 4 charts
│   ├── utils.ts                       ← fmtUSD, fmtTick, pColor, pColorA
│   └── chartDefaults.ts               ← Chart.js animation defaults
└── types/
    └── index.ts                       ← TypeScript interfaces matching C# DTOs
```

---

## Features

- **4 live charts** — Q1 Supply Cost Trend, Q2 Machine vs Part (stacked), Q3 Output vs Consumption (dual-axis), Q4 Operator Usage
- **Preview cards** — compact top-5 data points + stat pills summary
- **View Details** — full-page chart with all data + table toggle
- **Export CSV** — all 4 charts exported into one combined CSV file
- **Granularity filter** — Monthly / Weekly / Daily / Shiftly
- **Workcell filter** — dynamically loaded from database
- **Metric toggle** — Cost (USD) vs Quantity
- **KPI cards** — Total Supply Cost, Total Operator Usage, Top Operator, Top Machine
- **Error banner** with Retry button if DB is unreachable
- **Fully responsive** — desktop, tablet, mobile

---

## Colour Palette

| Token | Value | Used for |
|---|---|---|
| `--cyan` | `#00e5ff` | Primary accent, Q1 |
| `--green` | `#00e676` | Q2, output bars |
| `--amber` | `#ffab40` | Q3, consumption line |
| `--violet` | `#d500f9` | Q4, operators |
| `--bg-base` | `#030b16` | Page background |
| `--bg-card` | `#071626` | Card background |
