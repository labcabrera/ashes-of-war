## MODIFIED Requirements

### Requirement: Unit types are shown with NATO symbols
Wherever a unit type has an icon, the application SHALL show its NATO-style symbol, the same in every place. It MUST
NOT offer another set of icons. Only the table of a battle can show the photographs of the units instead.

#### Scenario: Company card and profile
- **WHEN** a user opens the list of companies and one of its profiles
- **THEN** the type of the company is shown with the same symbol as in its diagram

#### Scenario: User who had chosen the drawn icons
- **WHEN** a user who used the drawn icons opens the new version
- **THEN** NATO symbols are shown
