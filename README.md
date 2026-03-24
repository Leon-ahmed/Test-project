# TrustPay-MFS

## Quick start (local)
1) Install Node.js 18+
2) Create a MySQL database and run [schema.sql](schema.sql)
3) Copy `.env.example` to `.env` and fill DB values
4) Install deps: `npm install`
5) Run server: `npm start`
6) Open http://localhost:3000

## Railway deploy (simple)
1) Push this repo to GitHub
2) In Railway, create a new project from GitHub
3) Add a MySQL plugin
4) Set environment variables in Railway (these are provided by the MySQL plugin):
	- `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`, `MYSQLDATABASE`
5) Deploy. The app will start with `npm start`
6) Run [schema.sql](schema.sql) inside the Railway MySQL console once