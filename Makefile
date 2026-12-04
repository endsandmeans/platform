PYTHON ?= python3
DB ?= compose
export EM_DB_BACKEND := $(DB)
export NEXT_TELEMETRY_DISABLED := 1

.PHONY: setup dev demo test test-data test-http import-fec import-irs stop
setup:
	npm ci --cache .scratch/npm
	$(PYTHON) scripts/db.py setup

dev:
	$(PYTHON) scripts/db.py web

demo:
	$(PYTHON) scripts/db.py demo

test: test-computation test-ui test-data test-http

.PHONY: test-computation
test-computation:
	$(PYTHON) -m scripts.check_computation
	node scripts/check-computation.mjs
	node --test tests/computation.mjs

.PHONY: test-ui
test-ui:
	npm run check:ui
	npm run test:ui

test-data:
	$(PYTHON) -m unittest discover -s tests -v

test-http:
	npm run build
	$(PYTHON) -m scripts.check_http

import-fec:
	$(PYTHON) -m ingestion.import_records fec

import-irs:
	$(PYTHON) -m ingestion.import_records irs

stop:
	docker compose stop db

.PHONY: import-fec-transfers
import-fec-transfers:
	$(PYTHON) -m ingestion.fec_transfers

.PHONY: test-volume
test-volume:
	npm run build
	$(PYTHON) -m scripts.volume run
