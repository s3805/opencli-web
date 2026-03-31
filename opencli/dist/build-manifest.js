#!/usr/bin/env node
/**
 * Build-time CLI manifest compiler.
 *
 * Scans all YAML/TS CLI definitions and pre-compiles them into a single
 * manifest.json for instant cold-start registration (no runtime YAML parsing).
 *
 * Usage: npx tsx src/build-manifest.ts
 * Output: dist/cli-manifest.json
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import yaml from 'js-yaml';
import { getErrorMessage } from './errors.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIS_DIR = path.resolve(__dirname, 'clis');
const OUTPUT = path.resolve(__dirname, '..', 'dist', 'cli-manifest.json');
import { parseYamlArgs } from './yaml-schema.js';
import { isRecord } from './utils.js';
function extractBalancedBlock(source, startIndex, openChar, closeChar) {
    let depth = 0;
    let quote = null;
    let escaped = false;
    for (let i = startIndex; i < source.length; i++) {
        const ch = source[i];
        if (quote) {
            if (escaped) {
                escaped = false;
                continue;
            }
            if (ch === '\\') {
                escaped = true;
                continue;
            }
            if (ch === quote)
                quote = null;
            continue;
        }
        if (ch === '"' || ch === '\'' || ch === '`') {
            quote = ch;
            continue;
        }
        if (ch === openChar) {
            depth++;
        }
        else if (ch === closeChar) {
            depth--;
            if (depth === 0) {
                return source.slice(startIndex + 1, i);
            }
        }
    }
    return null;
}
function extractTsArgsBlock(source) {
    const argsMatch = source.match(/args\s*:/);
    if (!argsMatch || argsMatch.index === undefined)
        return null;
    const bracketIndex = source.indexOf('[', argsMatch.index);
    if (bracketIndex === -1)
        return null;
    return extractBalancedBlock(source, bracketIndex, '[', ']');
}
function parseInlineChoices(body) {
    const choicesMatch = body.match(/choices\s*:\s*\[([^\]]*)\]/);
    if (!choicesMatch)
        return undefined;
    const values = choicesMatch[1]
        .split(',')
        .map(s => s.trim().replace(/^['"`]|['"`]$/g, ''))
        .filter(Boolean);
    return values.length > 0 ? values : undefined;
}
export function parseTsArgsBlock(argsBlock) {
    const args = [];
    let cursor = 0;
    while (cursor < argsBlock.length) {
        const nameMatch = argsBlock.slice(cursor).match(/\{\s*name\s*:\s*['"`]([^'"`]+)['"`]/);
        if (!nameMatch || nameMatch.index === undefined)
            break;
        const objectStart = cursor + nameMatch.index;
        const body = extractBalancedBlock(argsBlock, objectStart, '{', '}');
        if (body == null)
            break;
        const typeMatch = body.match(/type\s*:\s*['"`](\w+)['"`]/);
        const defaultMatch = body.match(/default\s*:\s*([^,}]+)/);
        const requiredMatch = body.match(/required\s*:\s*(true|false)/);
        const helpMatch = body.match(/help\s*:\s*['"`]([^'"`]*)['"`]/);
        const positionalMatch = body.match(/positional\s*:\s*(true|false)/);
        let defaultVal = undefined;
        if (defaultMatch) {
            const raw = defaultMatch[1].trim();
            if (raw === 'true')
                defaultVal = true;
            else if (raw === 'false')
                defaultVal = false;
            else if (/^\d+$/.test(raw))
                defaultVal = parseInt(raw, 10);
            else if (/^\d+\.\d+$/.test(raw))
                defaultVal = parseFloat(raw);
            else
                defaultVal = raw.replace(/^['"`]|['"`]$/g, '');
        }
        args.push({
            name: nameMatch[1],
            type: typeMatch?.[1] ?? 'str',
            default: defaultVal,
            required: requiredMatch?.[1] === 'true',
            positional: positionalMatch?.[1] === 'true' || undefined,
            help: helpMatch?.[1] ?? '',
            choices: parseInlineChoices(body),
        });
        cursor = objectStart + body.length;
        if (cursor <= objectStart)
            break; // safety: prevent infinite loop
    }
    return args;
}
function scanYaml(filePath, site) {
    try {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const def = yaml.load(raw);
        if (!isRecord(def))
            return null;
        const cliDef = def;
        const strategyStr = cliDef.strategy ?? (cliDef.browser === false ? 'public' : 'cookie');
        const strategy = strategyStr.toUpperCase();
        const browser = cliDef.browser ?? (strategy !== 'PUBLIC');
        const args = parseYamlArgs(cliDef.args);
        return {
            site: cliDef.site ?? site,
            name: cliDef.name ?? path.basename(filePath, path.extname(filePath)),
            description: cliDef.description ?? '',
            domain: cliDef.domain,
            strategy: strategy.toLowerCase(),
            browser,
            args,
            columns: cliDef.columns,
            pipeline: cliDef.pipeline,
            timeout: cliDef.timeout,
            deprecated: cliDef.deprecated,
            replacedBy: cliDef.replacedBy,
            type: 'yaml',
            navigateBefore: cliDef.navigateBefore,
        };
    }
    catch (err) {
        process.stderr.write(`Warning: failed to parse ${filePath}: ${getErrorMessage(err)}\n`);
        return null;
    }
}
export function scanTs(filePath, site) {
    // TS adapters self-register via cli() at import time.
    // We statically parse the source to extract metadata for the manifest stub.
    const baseName = path.basename(filePath, path.extname(filePath));
    const relativePath = `${site}/${baseName}.js`;
    try {
        const src = fs.readFileSync(filePath, 'utf-8');
        // Helper/test modules should not appear as CLI commands in the manifest.
        if (!/\bcli\s*\(/.test(src))
            return null;
        const entry = {
            site,
            name: baseName,
            description: '',
            strategy: 'cookie',
            browser: true,
            args: [],
            type: 'ts',
            modulePath: relativePath,
        };
        // Extract description
        const descMatch = src.match(/description\s*:\s*['"`]([^'"`]*)['"`]/);
        if (descMatch)
            entry.description = descMatch[1];
        // Extract domain
        const domainMatch = src.match(/domain\s*:\s*['"`]([^'"`]*)['"`]/);
        if (domainMatch)
            entry.domain = domainMatch[1];
        // Extract strategy
        const stratMatch = src.match(/strategy\s*:\s*Strategy\.(\w+)/);
        if (stratMatch)
            entry.strategy = stratMatch[1].toLowerCase();
        // Extract browser: false (some adapters bypass browser entirely)
        const browserMatch = src.match(/browser\s*:\s*(true|false)/);
        if (browserMatch)
            entry.browser = browserMatch[1] === 'true';
        else
            entry.browser = entry.strategy !== 'public';
        // Extract columns
        const colMatch = src.match(/columns\s*:\s*\[([^\]]*)\]/);
        if (colMatch) {
            entry.columns = colMatch[1].split(',').map(s => s.trim().replace(/^['"`]|['"`]$/g, '')).filter(Boolean);
        }
        // Extract args array items: { name: '...', ... }
        const argsBlock = extractTsArgsBlock(src);
        if (argsBlock) {
            entry.args = parseTsArgsBlock(argsBlock);
        }
        // Extract navigateBefore: false / true / 'https://...'
        const navBoolMatch = src.match(/navigateBefore\s*:\s*(true|false)/);
        if (navBoolMatch) {
            entry.navigateBefore = navBoolMatch[1] === 'true';
        }
        else {
            const navStringMatch = src.match(/navigateBefore\s*:\s*['"`]([^'"`]+)['"`]/);
            if (navStringMatch)
                entry.navigateBefore = navStringMatch[1];
        }
        const deprecatedBoolMatch = src.match(/deprecated\s*:\s*(true|false)/);
        if (deprecatedBoolMatch) {
            entry.deprecated = deprecatedBoolMatch[1] === 'true';
        }
        else {
            const deprecatedStringMatch = src.match(/deprecated\s*:\s*['"`]([^'"`]+)['"`]/);
            if (deprecatedStringMatch)
                entry.deprecated = deprecatedStringMatch[1];
        }
        const replacedByMatch = src.match(/replacedBy\s*:\s*['"`]([^'"`]+)['"`]/);
        if (replacedByMatch)
            entry.replacedBy = replacedByMatch[1];
        return entry;
    }
    catch (err) {
        // If parsing fails, log a warning (matching scanYaml behaviour) and skip the entry.
        process.stderr.write(`Warning: failed to scan ${filePath}: ${getErrorMessage(err)}\n`);
        return null;
    }
}
/**
 * When both YAML and TS adapters exist for the same site/name,
 * prefer the TS version (it self-registers and typically has richer logic).
 */
export function shouldReplaceManifestEntry(current, next) {
    if (current.type === next.type)
        return false;
    return current.type === 'yaml' && next.type === 'ts';
}
export function buildManifest() {
    const manifest = new Map();
    if (fs.existsSync(CLIS_DIR)) {
        for (const site of fs.readdirSync(CLIS_DIR)) {
            const siteDir = path.join(CLIS_DIR, site);
            if (!fs.statSync(siteDir).isDirectory())
                continue;
            for (const file of fs.readdirSync(siteDir)) {
                const filePath = path.join(siteDir, file);
                if (file.endsWith('.yaml') || file.endsWith('.yml')) {
                    const entry = scanYaml(filePath, site);
                    if (entry) {
                        const key = `${entry.site}/${entry.name}`;
                        const existing = manifest.get(key);
                        if (!existing || shouldReplaceManifestEntry(existing, entry)) {
                            if (existing && existing.type !== entry.type) {
                                process.stderr.write(`⚠️  Duplicate adapter ${key}: ${existing.type} superseded by ${entry.type}\n`);
                            }
                            manifest.set(key, entry);
                        }
                    }
                }
                else if ((file.endsWith('.ts') && !file.endsWith('.d.ts') && !file.endsWith('.test.ts') && file !== 'index.ts') ||
                    (file.endsWith('.js') && !file.endsWith('.d.js') && !file.endsWith('.test.js') && file !== 'index.js')) {
                    const entry = scanTs(filePath, site);
                    if (entry) {
                        const key = `${entry.site}/${entry.name}`;
                        const existing = manifest.get(key);
                        if (!existing || shouldReplaceManifestEntry(existing, entry)) {
                            if (existing && existing.type !== entry.type) {
                                process.stderr.write(`⚠️  Duplicate adapter ${key}: ${existing.type} superseded by ${entry.type}\n`);
                            }
                            manifest.set(key, entry);
                        }
                    }
                }
            }
        }
    }
    return [...manifest.values()];
}
function main() {
    const manifest = buildManifest();
    fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
    fs.writeFileSync(OUTPUT, JSON.stringify(manifest, null, 2));
    const yamlCount = manifest.filter(e => e.type === 'yaml').length;
    const tsCount = manifest.filter(e => e.type === 'ts').length;
    console.log(`✅ Manifest compiled: ${manifest.length} entries (${yamlCount} YAML, ${tsCount} TS) → ${OUTPUT}`);
    // Restore executable permissions on bin entries.
    // tsc does not preserve the +x bit, so after a clean rebuild the CLI
    // entry-point loses its executable permission, causing "Permission denied".
    // See: https://github.com/jackwener/opencli/issues/446
    if (process.platform !== 'win32') {
        const pkgPath = path.resolve(__dirname, '..', 'package.json');
        try {
            const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
            const bins = typeof pkg.bin === 'string'
                ? { [pkg.name ?? 'cli']: pkg.bin }
                : pkg.bin ?? {};
            for (const binPath of Object.values(bins)) {
                const abs = path.resolve(__dirname, '..', binPath);
                if (fs.existsSync(abs)) {
                    fs.chmodSync(abs, 0o755);
                    console.log(`✅ Restored executable permission: ${binPath}`);
                }
            }
        }
        catch {
            // Best-effort; never break the build for a permission fix.
        }
    }
}
const entrypoint = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : null;
if (entrypoint === import.meta.url) {
    main();
}
