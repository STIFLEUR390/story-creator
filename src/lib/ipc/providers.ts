import { invokeCommand } from "./client"
import type {
  CreateProviderInput,
  ProviderConfig,
  ProviderConnectionTest,
  ProviderTextRequest,
  ProviderTextResponse,
  UpdateProviderInput,
} from "./types"

export function listProviders() {
  return invokeCommand<ProviderConfig[]>("providers_list")
}

export function getProvider(id: string) {
  return invokeCommand<ProviderConfig>("provider_get", { id })
}

export function createProvider(input: CreateProviderInput) {
  return invokeCommand<ProviderConfig>("provider_create", { input })
}

export function updateProvider(id: string, input: UpdateProviderInput) {
  return invokeCommand<ProviderConfig>("provider_update", { id, input })
}

export function deleteProvider(id: string) {
  return invokeCommand<void>("provider_delete", { id })
}

export function setDefaultProvider(id: string) {
  return invokeCommand<ProviderConfig>("provider_set_default", { id })
}

export function setProviderApiKey(providerId: string, apiKey: string) {
  return invokeCommand<ProviderConfig>("provider_set_api_key", {
    providerId,
    apiKey,
  })
}

export function deleteProviderApiKey(providerId: string) {
  return invokeCommand<ProviderConfig>("provider_delete_api_key", {
    providerId,
  })
}

export function testProviderConnection(id: string) {
  return invokeCommand<ProviderConnectionTest>("provider_test_connection", {
    id,
  })
}

export function listProviderModels(id: string) {
  return invokeCommand<string[]>("provider_list_models", { id })
}

export function generateProviderText(request: ProviderTextRequest) {
  return invokeCommand<ProviderTextResponse>("provider_generate_text", {
    request,
  })
}
