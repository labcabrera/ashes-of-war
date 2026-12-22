# end-to-end-tests Specification

## Purpose
Defines what is checked in a real browser before a change is accepted, so that the published application works as a
whole and lists saved by players survive every version.

## Requirements

### Requirement: The production bundle is what gets tested
The browser tests SHALL run against the production bundle, on a desktop and on a phone screen size. They MUST start
and stop the server they need, without services outside the repository.

#### Scenario: Run on a clean checkout
- **WHEN** a contributor with the dependencies and the browser installed runs the browser tests
- **THEN** the application is built and served, the tests run, and no server is left running

### Requirement: Every page opens in both languages
The tests SHALL open every page, including each unit, weapon, company, rules chapter and wiki article of the
catalogue, in English and Spanish. A page MUST fail if it throws an error, stays empty or shows an untranslated key.

#### Scenario: New entry without texts
- **WHEN** an entry is added to the catalogue and its page shows a translation key
- **THEN** the test fails and names the address and the key, without anyone adding the page to a list

### Requirement: Building an army is tested from start to finish
The tests SHALL create lists in both modes, fill slots, and check the points and the missing mandatory units.

#### Scenario: List of companies
- **WHEN** a company is added and one of its mandatory slots is filled using only the keyboard
- **THEN** the points rise by the cost of the unit and one fewer mandatory unit is reported missing

#### Scenario: Reload
- **WHEN** the page is reloaded after changing a list
- **THEN** the list has the same units, structure and points

#### Scenario: Export and import
- **WHEN** a list is exported and the file is imported
- **THEN** a second list with the same units and structure appears

### Requirement: Lists from published versions stay readable
The tests SHALL load data as saved by published versions of the application. Such data MUST be kept as a fixture for
each version that changed the format.

#### Scenario: List saved by 0.1.1
- **WHEN** the application opens with a list saved by version 0.1.1
- **THEN** all its units and their quantities are there

#### Scenario: Data from a later version
- **WHEN** the stored data has a version that the application does not know
- **THEN** a warning is shown and the stored data is left untouched

### Requirement: Failures can be investigated
When a browser test fails in continuous integration, the report SHALL be downloadable and include a trace of the
failed test. A test that only passes on a retry MUST be reported as flaky.

#### Scenario: Failure on GitHub
- **WHEN** a browser test fails in a CI run
- **THEN** the run fails and offers the report with the trace
