import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'

// Rendering the whole MUI page in jsdom can take most of the default 1 s when all test files run in parallel.
configure({ asyncUtilTimeout: 3000 })

// RTL only auto-cleans when Vitest globals are on; this project imports from 'vitest' explicitly.
afterEach(() => {
  cleanup()
})
