import '@testing-library/jest-dom/vitest'

import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// Every test starts logged out, with no leftover storage.
afterEach(() => {
  cleanup()
  localStorage.clear()
})
