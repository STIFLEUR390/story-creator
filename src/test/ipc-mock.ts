type MockHandler = (
  command: string,
  args?: Record<string, unknown>
) => unknown | Promise<unknown>

let handler: MockHandler = (command) => {
  throw new Error(`Commande IPC non mockée: ${command}`)
}

export function setIpcHandler(next: MockHandler) {
  handler = next
}

export function resetIpcHandler() {
  handler = (command) => {
    throw new Error(`Commande IPC non mockée: ${command}`)
  }
}

export async function mockInvoke(
  command: string,
  args?: Record<string, unknown>
): Promise<unknown> {
  return handler(command, args)
}

export function mockEmit() {
  return Promise.resolve()
}
