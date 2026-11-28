---
okf_version: "0.3"
title: openeng
description: Agent-maintained knowledge bundle for openeng, a three-phase coding agent CLI (enrich, plan, code) built on LangChain Deep Agents, LangGraph, Postgres and Redis.
---

# Start Here

* [System overview](/overview.md) - What openeng is, the phase flow, runtime boundaries, and where to start reading.
* [Maintenance contract](/maintenance.md) - Rules for agents that generate or refresh this bundle. Read before editing any concept.

Agents should load the `okf-first` skill before exploring source and the `okf-sync` skill after code changes.

# Architecture

* [Architecture index](/architecture/index.md) - Layer rules, entrypoint, DI, agent runtime, pipeline graph, persistence, config, deployment, testing, security, and errors.

# Requirements

* [Requirements index](/requirements/index.md) - The user-facing needs this codebase exists to satisfy.

# Features

* [Features index](/features/index.md) - One feature per module under `src/openeng/modules/`.

# Shared Knowledge

* [Data models index](/shared/data-models/index.md) - Dataclasses and TypedDicts that cross module boundaries.
* [References index](/shared/references/index.md) - SDK wrappers, repositories, helpers, prompts, and foundation classes.

# Conventions

Every concept carries `generated: { by, at }`, `status`, and `tags`. Code-narrating concepts also carry `modules`, naming the directories under `src/openeng/modules/` they narrate; requirements and playbooks omit it. Cross-boundary links start with `/`; sibling links are relative. The bundle is generated from source; when code and prose disagree, source wins.
