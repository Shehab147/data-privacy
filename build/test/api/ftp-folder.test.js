"use strict";
/*
 * Copyright (c) 2014-2026 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const supertest_1 = __importDefault(require("supertest"));
const setup_1 = require("./helpers/setup");
let app;
(0, node_test_1.before)(async () => {
    const result = await (0, setup_1.createTestApp)();
    app = result.app;
}, { timeout: 60000 });
void (0, node_test_1.describe)('/ftp', () => {
    void (0, node_test_1.it)('GET serves a directory listing', async () => {
        const res = await (0, supertest_1.default)(app)
            .get('/ftp');
        strict_1.default.equal(res.status, 404);
    });
    for (const path of ['/ftp/acquisitions.md', '/ftp/eastere.gg%2500.md', '/ftp/quarantine/juicy_malware_linux_amd_64.url']) {
        void (0, node_test_1.it)(`GET ${path} returns 404`, async () => {
            const res = await (0, supertest_1.default)(app).get(path);
            strict_1.default.equal(res.status, 404);
        });
    }
});
//# sourceMappingURL=ftp-folder.test.js.map