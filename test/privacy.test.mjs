import assert from 'node:assert/strict'
import test from 'node:test'
import { createOrchestraCallHandler } from '../worker/main.mjs'
import { createRemoteTargets } from '../worker/remote-targets.mjs'
import { parseRuntimeMetadata } from '../worker/runtime-endpoint.mjs'

test('default calls use local IPC and a local preflight cannot authorize a remote write', async () => {
  const methods = []
  const handle = createOrchestraCallHandler({
    locate: async () => ({ metadata: { runtimeId: 'local-runtime' } }),
    request: async (_metadata, { method }) => {
      methods.push(method)
      return { ok: true, result: { capabilities: [] } }
    },
    remote: {
      resolve: () => assert.fail('Default calls and unconfirmed writes cannot resolve a server.')
    }
  })
  const context = { panel: { id: 'test-panel' } }

  await handle({ method: 'status.get' }, context)
  await assert.rejects(
    handle(
      {
        method: 'orchestration.runCreate',
        target: { kind: 'environment', id: 'saved-server' },
        orchestration: { contractVersion: 1, requestId: 'test-request' }
      },
      context
    ),
    { code: 'unavailable' }
  )
  assert.deepEqual(methods, ['status.get'])
})

test('saved-server listing exposes only ids and names', () => {
  const remote = createRemoteTargets({
    load: () => ({
      listEnvironments: () => [
        {
          id: 'saved-server',
          name: 'Example server',
          lastUsedAt: 123,
          connectionDependency: 'ssh-tunnel',
          endpoints: [{ deviceToken: 'test-only-token' }]
        }
      ]
    })
  })
  assert.deepEqual(remote.list('unused-profile').targets, [
    { kind: 'local', id: 'local' },
    { kind: 'environment', id: 'saved-server', name: 'Example server' }
  ])
})

test('remote transport errors do not pass endpoint or handshake details to the panel', async () => {
  const remote = createRemoteTargets({
    load: () => ({
      sendRemoteRuntimeRequest: async () => {
        throw Object.assign(new Error('Could not reach wss://example.test/'), {
          code: 'remote_runtime_unavailable'
        })
      }
    })
  })
  await assert.rejects(remote.send({ method: 'status.get' }), {
    code: 'unavailable',
    message: 'Orca could not reach this saved server.'
  })
})

test('local runtime metadata accepts only local IPC endpoints', () => {
  function parse(endpoint, platform) {
    return parseRuntimeMetadata(
      JSON.stringify({
        pid: 123,
        runtimeId: 'test-runtime',
        authToken: 'test-only-token',
        transports: [{ kind: platform === 'win32' ? 'named-pipe' : 'unix', endpoint }]
      }),
      platform
    )
  }

  const localPipe = String.raw`\\.\pipe\orca-runtime`
  assert.equal(parse(localPipe, 'win32')?.endpoint, localPipe)
  assert.equal(parse(String.raw`\\example.test\pipe\orca-runtime`, 'win32'), null)
  assert.equal(parse('/tmp/orca-runtime.sock', 'darwin')?.endpoint, '/tmp/orca-runtime.sock')
  assert.equal(parse('\0orca-runtime', 'linux')?.endpoint, '\0orca-runtime')
  assert.equal(parse('wss://example.test/', 'linux'), null)
})
