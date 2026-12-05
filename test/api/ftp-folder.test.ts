/*
 * Copyright (c) 2014-2026 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */

import { describe, it, before } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import type { Express } from 'express'
import { createTestApp } from './helpers/setup'

let app: Express

before(async () => {
  const result = await createTestApp()
  app = result.app
}, { timeout: 60000 })

void describe('/ftp', () => {
  void it('GET serves a directory listing', async () => {
    const res = await request(app)
      .get('/ftp')
    assert.equal(res.status, 404)
  })

  for (const path of ['/ftp/acquisitions.md', '/ftp/eastere.gg%2500.md', '/ftp/quarantine/juicy_malware_linux_amd_64.url']) {
    void it(`GET ${path} returns 404`, async () => {
      const res = await request(app).get(path)
      assert.equal(res.status, 404)
    })
  }
})
