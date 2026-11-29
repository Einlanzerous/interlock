# Changelog

## [1.5.0](https://github.com/Einlanzerous/interlock/compare/v1.4.3...v1.5.0) (2026-11-29)


### Features

* **web:** serve a public GET /healthz (SATL-120) ([#36](https://github.com/Einlanzerous/interlock/issues/36)) ([71be8e9](https://github.com/Einlanzerous/interlock/commit/71be8e9abd0fc9da1fc4eae7a3a664eee4841bde))

## [1.4.3](https://github.com/Einlanzerous/interlock/compare/v1.4.2...v1.4.3) (2026-11-23)


### Bug Fixes

* **web:** frontend quality pass, Firefox 160 floor (ITLK-35) ([#34](https://github.com/Einlanzerous/interlock/issues/34)) ([5792b6e](https://github.com/Einlanzerous/interlock/commit/5792b6e26e171cd64c00a6061216ee6dd20150cd))

## [1.4.2](https://github.com/Einlanzerous/interlock/compare/v1.4.1...v1.4.2) (2026-10-24)


### Bug Fixes

* **deps:** bump nuxt, nodemailer, zod and transitives past known advisories (ITLK-34) ([#32](https://github.com/Einlanzerous/interlock/issues/32)) ([dfd72cb](https://github.com/Einlanzerous/interlock/commit/dfd72cbb1d2722bb37ef522558fb2f86806ebd1a))

## [1.4.1](https://github.com/Einlanzerous/interlock/compare/v1.4.0...v1.4.1) (2026-10-16)


### Bug Fixes

* **worker:** map the eLMS Final outcomes the Clerk actually emits (ITLK-33) ([#30](https://github.com/Einlanzerous/interlock/issues/30)) ([6e19f9a](https://github.com/Einlanzerous/interlock/commit/6e19f9aa737201f33da2e78e30f518d33e17693f))

## [1.4.0](https://github.com/Einlanzerous/interlock/compare/v1.3.0...v1.4.0) (2026-08-23)


### Features

* **health:** report version and sha, and give the worker a health listener (ITLK-32) ([#28](https://github.com/Einlanzerous/interlock/issues/28)) ([cdd3b23](https://github.com/Einlanzerous/interlock/commit/cdd3b239e46b267bfc0880b07adcffdda32e9120))

## [1.3.0](https://github.com/Einlanzerous/interlock/compare/v1.2.0...v1.3.0) (2026-07-20)


### Features

* **ITLK-23:** media / non-official correspondence in the ledger ([#26](https://github.com/Einlanzerous/interlock/issues/26)) ([d941b06](https://github.com/Einlanzerous/interlock/commit/d941b0650fcb5ab9e491e811d759fccddfc7da11))

## [1.2.0](https://github.com/Einlanzerous/interlock/compare/v1.1.0...v1.2.0) (2026-07-19)


### Features

* **ITLK-21:** organizations as first-class contacts in the CRM ([#24](https://github.com/Einlanzerous/interlock/issues/24)) ([0f193fc](https://github.com/Einlanzerous/interlock/commit/0f193fccf428a4f1781ff24cb2a5320d88da57ec))

## [1.1.0](https://github.com/Einlanzerous/interlock/compare/v1.0.2...v1.1.0) (2026-07-19)


### Features

* **ui:** wider layout, log-a-letter autofill, alerts tab badge, officials scroll ([#22](https://github.com/Einlanzerous/interlock/issues/22)) ([6dab783](https://github.com/Einlanzerous/interlock/commit/6dab78318b70b51996ddd163a2799b32a1d5c8fe))

## [1.0.2](https://github.com/Einlanzerous/interlock/compare/v1.0.1...v1.0.2) (2026-07-18)


### Bug Fixes

* **ITLK-20:** use : delimiter for auth hash (env-interpolation safe) ([#20](https://github.com/Einlanzerous/interlock/issues/20)) ([1379c3f](https://github.com/Einlanzerous/interlock/commit/1379c3f7df70f7f0c29304c505c97699a090bf36))

## [1.0.1](https://github.com/Einlanzerous/interlock/compare/v1.0.0...v1.0.1) (2026-07-16)


### Bug Fixes

* **ITLK-16:** copy @interlock/db manifest into the worker image ([#18](https://github.com/Einlanzerous/interlock/issues/18)) ([8e35e75](https://github.com/Einlanzerous/interlock/commit/8e35e755cf8b866362a44f136f28388d0348bc78))

## 1.0.0 (2026-07-16)


### Features

* **ITLK-16:** release-please + GHCR image publish (web/worker) ([#15](https://github.com/Einlanzerous/interlock/issues/15)) ([0576eca](https://github.com/Einlanzerous/interlock/commit/0576ecab6c392f1721eae3249f1b28525336e0a1))


### Bug Fixes

* **ITLK-17:** walk chi_clerk persons/bodies before matters on cold start ([#17](https://github.com/Einlanzerous/interlock/issues/17)) ([a26e47f](https://github.com/Einlanzerous/interlock/commit/a26e47f1cd7cb26d9b16a9104ba7ffa01220e52c))
