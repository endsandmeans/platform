PYTHON ?= python3
PROJECT_PYTHON := .local/python/bin/python
DB ?= compose
export EM_DB_BACKEND := $(DB)
export NEXT_TELEMETRY_DISABLED := 1

.PHONY: setup setup-hooks dev demo test test-data test-http import-fec import-irs stop
setup: setup-python
	npm ci --cache .scratch/npm
	$(PROJECT_PYTHON) scripts/db.py setup
	$(MAKE) setup-hooks

setup-hooks:
	git config --local core.hooksPath .githooks

.PHONY: setup-python
setup-python:
	install -d -m 700 .local
	$(PYTHON) -m venv .local/python
	$(PROJECT_PYTHON) -m pip --disable-pip-version-check --cache-dir .scratch/pip install --only-binary=:all: -r requirements.txt -r requirements-checks.txt

dev:
	$(PROJECT_PYTHON) scripts/db.py web

demo:
	$(PROJECT_PYTHON) scripts/db.py demo

test: test-repository-artifacts test-spec test-licenses test-computation test-ui test-data test-http test-perf

.PHONY: test-repository-artifacts
test-repository-artifacts:
	$(PROJECT_PYTHON) -m scripts.check_repository_artifacts

.PHONY: test-spec
test-spec:
	node --test tests/spec.mjs
	node scripts/spec.mjs check
	node scripts/spec.mjs changed origin/main

.PHONY: test-licenses
test-licenses:
	$(PROJECT_PYTHON) -m scripts.check_licenses

.PHONY: test-computation
test-computation:
	$(PROJECT_PYTHON) -m scripts.check_computation
	node scripts/check-computation.mjs
	node --test tests/computation.mjs

.PHONY: test-ui
test-ui:
	npm run check:ui
	npm run test:ui

test-data:
	$(PROJECT_PYTHON) -m unittest discover -s tests -v

.PHONY: build-web test-perf
build-web:
	npm run build

test-http: build-web
	$(PROJECT_PYTHON) -m scripts.check_http

test-perf: build-web
	$(PROJECT_PYTHON) -m tests.query_budget
	$(PROJECT_PYTHON) -m scripts.volume ci

import-fec:
	$(PROJECT_PYTHON) -m ingestion.import_records fec

import-irs:
	$(PROJECT_PYTHON) -m ingestion.import_records irs

stop:
	docker compose stop db

.PHONY: import-fec-transfers
import-fec-transfers:
	$(PROJECT_PYTHON) -m ingestion.fec_transfers

.PHONY: test-volume
test-volume:
	npm run build
	$(PROJECT_PYTHON) -m scripts.volume run

.PHONY: test-volume-projection
test-volume-projection:
	npm run build
	$(PROJECT_PYTHON) -m scripts.publication_projection

.PHONY: watch-feeds
watch-feeds:
	$(PROJECT_PYTHON) -m scripts.build_watch
