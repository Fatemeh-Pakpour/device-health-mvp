import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../test/renderApp'

describe('App smoke', () => {
  it('renders the Device Health heading inside the providers', () => {
    renderApp()

    expect(screen.getByRole('heading', { level: 1, name: 'Device Health' })).toBeTruthy()
  })
})
