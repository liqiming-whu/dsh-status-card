import { SessionDataService } from '@deepseek-ai/dsh-session-data'
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection'
import { SystemPrompt } from '@deepseek-ai/dsh-system-prompt'

// RC1's prompt service registers projections. Assembly must not open any session logs.
class TestSessionData extends SessionDataService {
  async createData() { throw new Error('Unexpected session creation') }
  async open() { throw new Error('Unexpected session read') }
}

export async function mountPromptService(ctx) {
  await ctx.plugin(TestSessionData).await()
  await ctx.plugin(SessionProjectionRegistry).await()
  await ctx.plugin(SystemPrompt, { includeHarnessIdentity: false }).await()
}
