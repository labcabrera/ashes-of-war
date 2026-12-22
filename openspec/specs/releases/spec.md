# releases Specification

## Purpose
Describes how versions of the application are numbered, recorded and explained, so that every version comes from
checked code and players and contributors can see what changed.

## Requirements

### Requirement: Merging into master creates the version
A push to `master` SHALL create a version when it contains changes that call for one, without anyone choosing the
number. No other branch SHALL create versions.

#### Scenario: Merge with new features
- **WHEN** `develop` is merged into `master` with at least one `feat` commit since the last version
- **THEN** a new version is created with its tag and its page in GitHub Releases

#### Scenario: Nothing to release
- **WHEN** the merge only has commits of types such as `docs`, `test`, `ci` or `chore`
- **THEN** no version is created and the run succeeds

#### Scenario: Push to develop
- **WHEN** commits are pushed to `develop`
- **THEN** no version is created

### Requirement: The number follows the commits
The version SHALL follow Semantic Versioning: `feat` raises the minor number, and `fix`, `perf` and `revert` the patch
number. While the major number is 0, an incompatible change MUST raise the minor number; reaching 1.0.0 is a decision
of the owner.

#### Scenario: Only fixes
- **WHEN** the last version is 0.2.0 and there are only `fix` commits since
- **THEN** the new version is 0.2.1

#### Scenario: Incompatible change before 1.0.0
- **WHEN** the last version is 0.2.1 and a commit is marked as an incompatible change
- **THEN** the new version is 0.3.0

### Requirement: Only checked code is released
A version SHALL be created only after lint, unit tests, build and browser tests pass on the same commit.

#### Scenario: Failing check
- **WHEN** any check fails on `master`
- **THEN** no tag and no version are created

### Requirement: Versions are recorded on GitHub only
Each version SHALL have a tag in the existing format, without a prefix (`0.2.0`), and notes grouped by type of change.
Creating a version MUST NOT add commits to any branch.

#### Scenario: After a release
- **WHEN** a version has been created
- **THEN** `master` and `develop` have the same commits as before

### Requirement: Commit messages are checked
Commit messages SHALL follow Conventional Commits. They MUST be checked when committing and again in continuous
integration, and only for commits added after this rule was adopted.

#### Scenario: Message without a type
- **WHEN** a contributor commits with the message "Added a unit"
- **THEN** the commit is rejected with an explanation

#### Scenario: Hook skipped
- **WHEN** a commit with an invalid message reaches GitHub
- **THEN** the CI run fails and names the commit

### Requirement: Creating a version does not deploy
Creating a version SHALL NOT change the published site. Deployment MUST remain a separate, manual action.

#### Scenario: New version
- **WHEN** a version is created
- **THEN** the published site keeps serving what it had until someone deploys
