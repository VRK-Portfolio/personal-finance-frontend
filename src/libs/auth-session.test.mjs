import assert from 'node:assert/strict'
import test from 'node:test'
import axios, { AxiosError } from 'axios'
import { installSessionExpiryInterceptor } from './auth-session.ts'

function failingClient(status) {
    let requestError
    const client = axios.create({
        adapter: async config => {
            requestError = new AxiosError('Request failed', undefined, config, undefined,
                status === undefined ? undefined : {
                    status, statusText: 'Request failed', data: {}, headers: {}, config,
                })
            throw requestError
        },
    })
    return { client, getError: () => requestError }
}

test('protected request failures end the session on 401 and preserve the original error', async () => {
    const { client, getError } = failingClient(401)
    let expirations = 0
    installSessionExpiryInterceptor(client, () => expirations++)

    await assert.rejects(client.get('/users/me'), error => error === getError())
    await assert.rejects(client.post('/workspace/create', {}), error => error === getError())
    assert.equal(expirations, 2)
})

test('authentication endpoints keep their own unauthorized handling', async () => {
    const { client } = failingClient(401)
    let expirations = 0
    installSessionExpiryInterceptor(client, () => expirations++)

    for (const endpoint of ['login', 'register', 'logout', 'check']) {
        await assert.rejects(client.post(`/auth/${endpoint}`))
    }
    assert.equal(expirations, 0)
})

test('permission, missing-resource, server, and network errors do not end the session', async () => {
    for (const status of [403, 404, 500, undefined]) {
        const { client, getError } = failingClient(status)
        let expirations = 0
        installSessionExpiryInterceptor(client, () => expirations++)

        await assert.rejects(client.get('/workspace/missing'), error => error === getError())
        assert.equal(expirations, 0)
    }
})

test('disposing the handler prevents stale expiry callbacks', async () => {
    const { client } = failingClient(401)
    let expirations = 0
    const dispose = installSessionExpiryInterceptor(client, () => expirations++)
    dispose()

    await assert.rejects(client.get('/users/me'))
    assert.equal(expirations, 0)
})
