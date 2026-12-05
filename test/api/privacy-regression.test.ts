/*
 * Copyright (c) 2014-2026 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */

import { describe, it, before } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import type { Express } from 'express'
import { createTestApp } from './helpers/setup'
import { login } from './helpers/auth'
import * as db from '../../data/mongodb'
import * as security from '../../lib/insecurity'

let app: Express
before(async () => { app = (await createTestApp()).app }, { timeout: 60000 })

void describe('privacy regression checks', () => {
  void it('creates a customer even when a privileged role is supplied', async () => {
    const res = await request(app).post('/api/Users').send({ email: 'privacy-regression@example.test', password: 'password', role: 'admin' })
    assert.equal(res.status, 201)
    assert.equal(res.body.data.role, 'customer')
    const session = await login(app, { email: 'privacy-regression@example.test', password: 'password' })
    assert.ok(session.token)
  })

  void it('exports only orders with the authenticated owner and excludes old unowned records', async () => {
    const { token } = await login(app, { email: 'jim@juice-sh.op', password: 'ncc-1701' })
    const user = security.authenticatedUsers.get(token)
    assert.ok(user?.data?.id)
    const email = user.data.email.replace(/[aeiou]/gi, '*')
    const suffix = Date.now().toString()
    const ownId = 'own-' + suffix
    const otherId = 'other-' + suffix
    const oldId = 'old-' + suffix
    const order = { email, totalPrice: 1, products: [], bonus: 0, eta: '1' }
    await db.ordersCollection.insert({ ...order, orderId: ownId, ownerId: user.data.id })
    await db.ordersCollection.insert({ ...order, orderId: otherId, ownerId: -1 })
    await db.ordersCollection.insert({ ...order, orderId: oldId })
    const res = await request(app).post('/rest/user/data-export').set('Authorization', 'Bearer ' + token).send({ UserId: -1 })
    assert.equal(res.status, 200)
    const ids = JSON.parse(res.body.userData).orders.map((item: { orderId: string }) => item.orderId)
    assert.ok(ids.includes(ownId))
    assert.ok(!ids.includes(otherId))
    assert.ok(!ids.includes(oldId))
    const history = await request(app).get('/rest/order-history').set('Authorization', 'Bearer ' + token)
    assert.equal(history.status, 200)
    const historyIds = history.body.data.map((item: { orderId: string }) => item.orderId)
    assert.ok(historyIds.includes(ownId))
    assert.ok(!historyIds.includes(otherId))
    assert.ok(!historyIds.includes(oldId))
  })
})

void describe('passkey privacy regression', () => {
  void it('rejects a forged signature without issuing a session', async () => {
    const { loadVictimCredential, buildAssertion } = await import('./helpers/passkey')
    const victim = await loadVictimCredential()
    const headers = { host: 'localhost:3000' }
    const options = await request(app).post('/rest/passkey/login-options').set(headers).send({ email: 'passkey-user@juice-sh.op' })
    assert.equal(options.status, 200)
    const assertion = buildAssertion(victim, options.body.options.challenge, { tamper: true, counter: 1 })
    const res = await request(app).post('/rest/passkey/login-verify').set(headers).send({ assertion, authToken: options.body.authToken })
    assert.equal(res.status, 401)
    assert.equal(res.body.authentication, undefined)
  })
})
