import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AGENT, DEST_A } from '../../test/fixtures'
import { renderWithProviders } from '../../test/renderWithProviders'
import { AgentManager } from './AgentManager'

describe('AgentManager', () => {
  it('renders the empty state with registration disabled', () => {
    renderWithProviders(<AgentManager agents={[]} onAdd={vi.fn()} onRemove={vi.fn()} saving={false} error={null} />)

    expect(screen.getByRole('list')).toBeEmptyDOMElement()
    expect(screen.getByRole('button', { name: 'Register agent' })).toBeDisabled()
  })

  it('renders each registered agent with an enabled remove action when multiple agents exist', () => {
    renderWithProviders(<AgentManager agents={[AGENT, DEST_A]} onAdd={vi.fn()} onRemove={vi.fn()} saving={false} error={null} />)

    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'Remove' })).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'Remove' })[0]).toBeEnabled()
    expect(screen.getAllByRole('button', { name: 'Remove' })[1]).toBeEnabled()
  })

  it('adds a valid agent only after confirmation', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn().mockResolvedValue(undefined)
    renderWithProviders(<AgentManager agents={[AGENT]} onAdd={onAdd} onRemove={vi.fn()} saving={false} error={null} />)

    await user.type(screen.getByRole('textbox', { name: 'Agent Stellar address' }), DEST_A)
    await user.click(screen.getByRole('button', { name: 'Register agent' }))

    const dialog = within(screen.getByRole('dialog', { name: 'Register this agent?' }))
    await user.click(dialog.getByRole('button', { name: 'Sign & register' }))

    await waitFor(() => expect(onAdd).toHaveBeenCalledWith(DEST_A))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Agent Stellar address' })).toHaveValue('')
  })

  it('removes the selected agent only after confirmation', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn().mockResolvedValue(undefined)
    renderWithProviders(<AgentManager agents={[AGENT, DEST_A]} onAdd={vi.fn()} onRemove={onRemove} saving={false} error={null} />)

    await user.click(screen.getAllByRole('button', { name: 'Remove' })[0])

    const dialog = within(screen.getByRole('dialog', { name: 'Deregister this agent?' }))
    await user.click(dialog.getByRole('button', { name: 'Sign & deregister' }))

    await waitFor(() => expect(onRemove).toHaveBeenCalledWith(AGENT))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('prevents removing the last registered agent', () => {
    renderWithProviders(<AgentManager agents={[AGENT]} onAdd={vi.fn()} onRemove={vi.fn()} saving={false} error={null} />)

    const removeButton = screen.getByRole('button', { name: 'Remove' })
    expect(removeButton).toBeDisabled()
    expect(removeButton).toHaveAttribute('title', 'At least one agent must remain registered.')
  })

  it('disables confirmation while an agent change is being saved', async () => {
    const user = userEvent.setup()
    renderWithProviders(<AgentManager agents={[AGENT, DEST_A]} onAdd={vi.fn()} onRemove={vi.fn()} saving error={null} />)

    await user.click(screen.getAllByRole('button', { name: 'Remove' })[0])

    const dialog = screen.getByRole('dialog', { name: 'Deregister this agent?' })
    expect(dialog).toHaveAttribute('aria-busy', 'true')
    expect(within(dialog).getByRole('button', { name: 'Working…' })).toBeDisabled()
  })
})
