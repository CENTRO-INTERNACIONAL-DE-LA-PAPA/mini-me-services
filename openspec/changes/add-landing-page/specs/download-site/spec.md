# Spec Delta

## Purpose

The site is Mini-Me's public page: it says what Mini-Me is and lets a visitor download the latest
stable or Canary build of the desktop app for their system, straight from `mini-me-v2`'s GitHub
releases.

## ADDED Requirements

### Requirement: The site offers the latest stable release for every desktop system
The site SHALL link to the latest published, non-pre-release `mini-me-v2` release's file for each
system: macOS, Windows and Linux. On Linux it SHALL let the visitor choose between the AppImage
and the `.deb` package. A system the release has no file for SHALL link to the releases page.

#### Scenario: Stable builds after newer Canary builds
- **WHEN** the newest releases are Canary builds and an older release is the latest stable one
- **THEN** each system's download links to that stable release's file, not a Canary file

#### Scenario: A Linux visitor picks the .deb package
- **WHEN** a visitor chooses `.deb` on the Linux card
- **THEN** both the stable and the Canary download on that card link to `.deb` files

### Requirement: The site offers Canary only when it is newer than stable
The site SHALL offer the newest published pre-release as Canary, for the same system and format
as the stable download beside it, only when it was published after the latest stable release.

#### Scenario: A stable release follows the last Canary build
- **WHEN** the latest stable release was published after the newest Canary build
- **THEN** no Canary download is offered

### Requirement: The site recommends the visitor's own system
When the browser reports a desktop system, the site's main download button SHALL download that
system's stable file and the system's card SHALL be marked as the visitor's. A phone, a tablet
or an unknown system SHALL get a button to the download section instead, with no card marked.

#### Scenario: A Windows visitor
- **WHEN** a visitor on Windows opens the site
- **THEN** the main button downloads the Windows installer and the Windows card is marked as
  theirs

#### Scenario: A visitor on a phone
- **WHEN** a visitor opens the site on a phone or tablet
- **THEN** the main button leads to the download section, which offers every system

### Requirement: The site spends at most one GitHub request an hour per browser
The site SHALL keep GitHub's answer in the visitor's browser and reuse it for an hour. A lookup
SHALL make one request to GitHub, and a second only when none of the newest 30 releases is a
stable release.

#### Scenario: A reload within the hour
- **WHEN** a visitor reloads the site less than an hour after it last asked GitHub
- **THEN** it makes no request to GitHub and offers the same downloads

### Requirement: The site still offers downloads when GitHub cannot be reached
When GitHub refuses or cannot be reached, the site SHALL offer the downloads from the last answer
the browser kept, however old. With no kept answer, every download SHALL link to the releases
page, and the site SHALL say that GitHub could not be reached.

#### Scenario: The address has used its hourly requests
- **WHEN** GitHub refuses a lookup and the browser kept an answer from an earlier visit
- **THEN** the site offers that answer's downloads

#### Scenario: A first visit while GitHub is unreachable
- **WHEN** GitHub cannot be reached and the browser has no kept answer
- **THEN** every download links to the `mini-me-v2` releases page

### Requirement: The site's motion respects the visitor's settings
The site SHALL stop its decorative motion when the visitor's system asks for reduced motion.

#### Scenario: Reduced motion is on
- **WHEN** a visitor whose system asks for reduced motion opens the site
- **THEN** the Mini-Mes in the hero stand still
