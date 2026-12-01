# DICT-SIAMS

DICT-SIAMS is the Smart Inventory and Asset Management System. This repository contains the application source code:

- `backend/` — Django REST API and database migrations
- `frontend/` — React/Vite user interface

The frontend is published with GitHub Pages at
https://barods.github.io/DICT-Siams-new/ after the GitHub Actions deployment
completes. This is a frontend-only preview; login, inventory data, and other API
features require the Django backend to be hosted separately and are not available
on the GitHub Pages site.

## Requirements

- Git
- Python 3.12
- Node.js 22 LTS (includes npm)
- XAMPP with MySQL enabled

## Get the system

```powershell
git clone https://github.com/Barods/DICT-Siams-new.git
cd DICT-Siams-new
```

## Configure and run the backend

1. Start MySQL in the XAMPP Control Panel.
2. In phpMyAdmin, create a database named `siams_db`.
3. Open PowerShell in the cloned repository and run:

```powershell
cd backend
py -3.12 -m pip install pipenv
pipenv install
$env:DJANGO_SECRET_KEY = pipenv run python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
pipenv run python manage.py migrate
pipenv run python manage.py runserver 127.0.0.1:8000
```

The database defaults to MySQL on `localhost:3306`, database `siams_db`, user `root`, and an empty password, as in a default local XAMPP setup. To use different MySQL settings, set `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT` in this PowerShell window before starting Django.

The API is available at `http://localhost:8000`. Keep this PowerShell window open.

## Configure and run the frontend

Open a second PowerShell window in the repository folder and run:

```powershell
cd frontend
npm ci
npm run dev
```

Open the address printed by Vite (by default, `http://localhost:4173`). The frontend connects to the API at `http://localhost:8000` by default. To use a different API origin, set `VITE_API_BASE_URL` before starting Vite, for example:

```powershell
$env:VITE_API_BASE_URL = "http://localhost:8000"
npm run dev
```

## Create the first administrator

The account model requires an office. After database migrations, use phpMyAdmin's SQL tab to create an initial office:

```sql
INSERT INTO offices_office (name, officeMail, street, city, province, region, numusers)
VALUES ('Headquarters', 'hq@example.com', '123 Main St', 'Cagayan de Oro', 'Misamis Oriental', 'Northern Mindanao', 0);
```

Then, in a PowerShell window, create an administrator:

```powershell
cd backend
pipenv run python manage.py createsuperuser
```

Follow the prompts and use the ID of the office you created when asked for `office`.

## Configuration and security

- Set a unique `DJANGO_SECRET_KEY` for each environment. The example above is for local development only.
- Email credentials are optional for local use. Configure `EMAIL_HOST_USER` and `EMAIL_HOST_PASSWORD` as environment variables if email delivery is needed.
- Never commit `.env` files, passwords, uploaded documents, or production secrets. The repository excludes local environment files and uploaded media.
- This setup is for local development. Do not expose Django's development server to the public internet.
