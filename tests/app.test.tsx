import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App, getGreeting } from '../src/main'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('SYNAPTRA core workflows', () => {
  it('uses the correct time-based greeting', () => {
    expect(getGreeting(8)).toBe('Good morning')
    expect(getGreeting(14)).toBe('Good afternoon')
    expect(getGreeting(18)).toBe('Good evening')
    expect(getGreeting(23)).toBe('Good night')
    expect(getGreeting(3)).toBe('Good night')
  })

  it('renders the overview with the primary KPI signals', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: new RegExp(`^${getGreeting()}, Dabi$`) })).toBeInTheDocument()
    expect(screen.getByText('$2.84M')).toBeInTheDocument()
    expect(screen.getAllByText('96.2%')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Investigate' })).toBeEnabled()
  })

  it('validates an empty investigation question', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Investigate' }))

    expect(screen.getByText('Ask a question about your business data first.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: new RegExp(`^${getGreeting()}, Dabi$`) })).toBeInTheDocument()
  })

  it('runs an investigation and exposes evidence', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByPlaceholderText('Ask why something changed, or what happens next…'), 'Why did revenue decrease this month?')
    await user.click(screen.getByRole('button', { name: 'Investigate' }))
    expect(await screen.findByRole('heading', { name: 'Why did revenue decrease this month?' }, { timeout: 2500 })).toBeInTheDocument()
    expect(screen.getByText('Revenue decreased primarily because Electronics sales fell in the West region, while returning-customer orders also softened.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Inspect calculations' }))
    expect(screen.getByRole('heading', { name: 'Calculation details' })).toBeInTheDocument()
    expect(screen.getAllByText('Electronics · West')).toHaveLength(2)
    expect(screen.getByText(/SELECT region, category/)).toBeInTheDocument()
  })

  it('navigates to the data catalog and opens/closes the upload dialog', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Data catalog' }))
    expect(screen.getByRole('heading', { name: 'Data catalog' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add dataset' }))
    expect(screen.getByRole('heading', { name: 'Add a dataset' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Close upload dialog' }))
    expect(screen.queryByRole('heading', { name: 'Add a dataset' })).not.toBeInTheDocument()
  })

  it('accepts a CSV/XLSX file selection in the upload dialog', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Add another dataset CSV, XLSX, or PostgreSQL' }))
    const file = new File(['date,revenue\n2026-06-01,100'], 'sales.csv', { type: 'text/csv' })

    fireEvent.change(screen.getByLabelText('Choose file'), { target: { files: [file] } })

    expect(screen.getByText('sales.csv')).toBeInTheDocument()
    expect(screen.getByLabelText('Choose another file')).toBeInTheDocument()
  })

  it('opens a dataset preview when a source is selected', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Data catalog' }))
    await user.click(screen.getByRole('button', { name: 'Open Sales transactions data' }))

    expect(screen.getByRole('heading', { name: 'Sales transactions' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Sales transactions data preview' })).toBeInTheDocument()
    expect(screen.getByText('Preview is loaded in 40-row pages to keep large datasets responsive.')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(41)
  })

  it('lazy-loads the next data page near the bottom of the preview', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Data catalog' }))
    await user.click(screen.getByRole('button', { name: 'Open Sales transactions data' }))
    const viewport = screen.getByRole('region', { name: 'Sales transactions data preview' })

    Object.defineProperties(viewport, { scrollTop: { configurable: true, value: 900 }, clientHeight: { configurable: true, value: 500 }, scrollHeight: { configurable: true, value: 1000 } })
    fireEvent.scroll(viewport)

    expect(await screen.findByText('Showing 1–80 of 2.4M rows', {}, { timeout: 1500 })).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(81)
  })

  it('makes the previously inert decision actions observable', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByPlaceholderText('Ask why something changed, or what happens next…'), 'Why did revenue decrease this month?')
    await user.click(screen.getByRole('button', { name: 'Investigate' }))
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Why did revenue decrease this month?' })).toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: 'Create action' }))
    expect(screen.getAllByRole('status').some((status) => status.textContent?.includes('Action created in the decision queue'))).toBe(true)
    expect(screen.getByText('Added to decision queue')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Action created' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Save report' }))
    expect(screen.getAllByRole('status').some((status) => status.textContent?.includes('Decision report saved to Reports'))).toBe(true)
  })

  it('keeps all top-level views reachable', async () => {
    const user = userEvent.setup()
    render(<App />)

    for (const view of ['Investigations', 'Data catalog', 'Forecasts', 'Reports']) {
      await user.click(screen.getByRole('button', { name: view, exact: true }))
      expect(screen.getByRole('heading', { name: view === 'Investigations' ? 'Why did revenue decrease this month?' : view })).toBeInTheDocument()
    }
  })

  it('opens workspace settings and saves preferences', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Workspace settings' }))
    expect(screen.getByRole('heading', { name: 'Workspace settings' })).toBeInTheDocument()
    await user.clear(screen.getByRole('textbox', { name: 'Workspace name' }))
    await user.type(screen.getByRole('textbox', { name: 'Workspace name' }), 'Dabi Analytics')
    await user.click(screen.getByRole('button', { name: 'Save settings' }))
    expect(screen.getByRole('status')).toHaveTextContent('Workspace settings saved')
  })

  it('opens a real forecast workspace instead of only showing a toast', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Forecasts', exact: true }))
    await user.click(screen.getByRole('button', { name: 'Open revenue forecast' }))

    expect(screen.getByRole('heading', { name: 'Q3 revenue forecast' })).toBeInTheDocument()
    expect(screen.getByText('Projected revenue')).toBeInTheDocument()
    expect(screen.getByText('West-region inventory risk')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Back to forecasts/ }))
    expect(screen.getByRole('heading', { name: 'Forecasts' })).toBeInTheDocument()
  })

  it('opens workspace search and filters results', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(screen.getByRole('heading', { name: 'Search SYNAPTRA' })).toBeInTheDocument()
    await user.type(screen.getByRole('textbox', { name: 'Search workspace' }), 'forecast')
    expect(screen.getByRole('button', { name: 'Q3 revenue forecast' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Revenue decline explained' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close search' }))
    expect(screen.queryByRole('heading', { name: 'Search SYNAPTRA' })).not.toBeInTheDocument()
  })

  it('opens a report detail view from Reports', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Reports', exact: true }))
    await user.click(screen.getAllByRole('button', { name: 'Open' })[0])
    expect(screen.getByRole('heading', { name: 'Revenue decline explained' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Decision Passport' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Back to reports/ }))
    expect(screen.getByRole('heading', { name: 'Reports' })).toBeInTheDocument()
  })
})
