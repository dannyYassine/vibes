# Test Location

## Rule

Co-locate tests with the module they exercise. Do not create a project-level `tests/` directory.

A test file belongs to exactly one module. If a test needs several modules, it is either an integration test owned by the usecase module or a functional test owned by the delivery module. Shared fakes, bootstraps, and test containers are test support, not tests; put them in a dedicated support package.

## Layouts

### Python

```
src/<app>/
  modules/
    <module>/
      tests/
        test_<behavior>.py
  testing/                 # shared fakes, test container, project fixture
```

### Laravel / PHP

```
app/
  Modules/
    <Module>/
      Tests/
        <Behavior>Test.php
  Testing/                 # shared Bootstrap, fakes, factories
```

### TypeScript

```
src/
  modules/
    <module>/
      tests/
        <behavior>.test.ts
  testing/                 # shared fakes and test setup
```

## Mapping

| Test kind | Lives with |
|---|---|
| Unit test of a service-helper | The module that owns the service-helper |
| Integration test of a usecase | The module that owns the usecase |
| Repository integration test | The module that owns the repository |
| Functional test of a controller/command/listener | The module that owns the delivery mechanism |
| Cross-cutting bootstrap, fakes, factories | The shared test-support package |

## Rules

- One test file belongs to one module.
- Name the file after the behavior or the class under test, not the layer folder.
- Do not create `tests/Unit/`, `tests/Feature/`, or `tests/Integration/` trees.
- Do not put shared fakes in a production module.
- If a framework forces a central test directory, mirror the module path inside it and document the exception in the project's `.okf` testing concept.
- When a module has no tests, say so in its test documentation instead of creating an empty tree.

## Anti-patterns

| Anti-pattern | Fix |
|---|---|
| `tests/Feature/CreateUserTest.php` | `app/Modules/User/Tests/CreateUserTest.php` |
| `tests/unit/test_agent.py` | `src/<app>/modules/agent/tests/test_agent.py` |
| Shared `FakeAgent` under a feature module | Move it to `src/<app>/testing/` |
| One test file covering several modules | Split by owning module, or make it an integration test of the coordinating usecase |
