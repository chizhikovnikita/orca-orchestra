# Orchestra localization

[Русский](LOCALIZATION.md)

The panel uses i18next from its pinned Orca build input. English copy lives in source translate calls and the bundled upstream English resources. The [build directory](../source/overlay/config/scripts/orchestra-plugin/) contains the Russian and Simplified Chinese catalogs. The build embeds these catalogs in panel.html. Locale loading takes place offline.

The header selector applies the language to the current panel and saves `orchestra.interfaceLanguage` in the frame's private localStorage. Missing or unknown preferences select Russian. A missing message falls back to English. In a browser frame with an opaque origin, the selection lasts until the frame closes. Orca displays the static manifest fields.

1. Add a semantic `orchestra.<section>.<purpose>` key and an English fallback to the relevant component. Update both catalogs and preserve interpolation parameters such as `{{name}}`. Use Intl to format quantities and dates.
2. To add a language, add its catalog, selector option and validation in the locale module, and register it in the build. Use i18next plural categories or a counter label followed by the value.
3. Run `node --test test/*.test.mjs`. Verify both languages and offline catalogs. For a full rebuild, use the revision in the [developer guide](DEVELOPMENT.md) in an isolated environment.
4. When porting reviewed changes, update the Russian and English documentation, check catalog keys, and validate the resulting package. Compare task IDs, status values, commands and operation parameters across locales.

Glossary: запуск — run, исполнитель — worker, назначение — dispatch, задача — task, контрольная точка принятия решения — decision gate, узел — host, рабочий процесс — workflow.
