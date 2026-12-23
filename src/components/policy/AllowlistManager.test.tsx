import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AllowlistManager } from './AllowlistManager'

const VALID_ADDRESS = 'GA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJVSGZ'
const SECOND_ADDRESS = 'GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H'
const THIRD_ADDRESS = 'GCEZWKCA5VLDNRLN3RPRJMRZOX3Z6G5CHCGSNFHEYVXM3XOJMDS674JZ'
const INVALID_ADDRESS = 'not-a-real-address'

function makeAddress(index: number): string {
  // Deterministic, checksum-free placeholder addresses are not valid Stellar
  // addresses, so tests that need many valid entries reuse the known-good ones.
  return [VALID_ADDRESS, SECOND_ADDRESS, THIRD_ADDRESS][index % 3]
}

function csvFile(content: string, name = 'allowlist.csv'): File {
  return new File([content], name, { type: 'text/csv' })
}

describe('AllowlistManager', () => {
  it('keeps Approve disabled until a valid Stellar address and a label are entered', async () => {
    const user = userEvent.setup()
    render(<AllowlistManager allowlist={[]} onAdd={vi.fn()} onRemove={vi.fn()} saving={false} error={null} />)

    const approveButton = screen.getByRole('button', { name: 'Approve destination' })
    expect(approveButton).toBeDisabled()

    await user.type(screen.getByPlaceholderText('Stellar address (G...)'), 'not-a-real-address')
    expect(screen.getByText("That doesn't look like a valid Stellar address.")).toBeInTheDocument()
    expect(approveButton).toBeDisabled()
  })

  it('enables Approve once a valid address and label are both present, and submits them on confirm', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn().mockResolvedValue(undefined)
    render(<AllowlistManager allowlist={[]} onAdd={onAdd} onRemove={vi.fn()} saving={false} error={null} />)

    await user.type(screen.getByPlaceholderText('Label, e.g. OpenAI API'), 'OpenAI API')
    await user.type(screen.getByPlaceholderText('Stellar address (G...)'), VALID_ADDRESS)

    const approveButton = screen.getByRole('button', { name: 'Approve destination' })
    expect(approveButton).toBeEnabled()

    await user.click(approveButton)
    await user.click(screen.getByRole('button', { name: 'Sign & approve' }))

    expect(onAdd).toHaveBeenCalledWith(VALID_ADDRESS, 'OpenAI API')
  })

  it('warns instead of allowing a duplicate destination', async () => {
    const user = userEvent.setup()
    render(
      <AllowlistManager
        allowlist={[{ destination: VALID_ADDRESS, category: 'Existing' }]}
        onAdd={vi.fn()}
        onRemove={vi.fn()}
        saving={false}
        error={null}
      />,
    )

    await user.type(screen.getByPlaceholderText('Label, e.g. OpenAI API'), 'Duplicate')
    await user.type(screen.getByPlaceholderText('Stellar address (G...)'), VALID_ADDRESS)

    expect(screen.getByText('This destination is already approved.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Approve destination' })).toBeDisabled()
  })

  describe('CSV import', () => {
    it('previews valid rows before building transactions', async () => {
      const user = userEvent.setup()
      const onAdd = vi.fn().mockResolvedValue(undefined)
      render(<AllowlistManager allowlist={[]} onAdd={onAdd} onRemove={vi.fn()} saving={false} error={null} />)

      const input = screen.getByLabelText(/import csv/i)
      await user.upload(
        input,
        csvFile(`label,address\nOpenAI API,${VALID_ADDRESS}\nAnthropic,${SECOND_ADDRESS}\n`),
      )

      const preview = await screen.findByRole('region', { name: /import preview/i })
      expect(within(preview).getByText('OpenAI API')).toBeInTheDocument()
      expect(within(preview).getByText(VALID_ADDRESS)).toBeInTheDocument()
      expect(within(preview).getByText('Anthropic')).toBeInTheDocument()
      expect(within(preview).getByText(SECOND_ADDRESS)).toBeInTheDocument()
      expect(onAdd).not.toHaveBeenCalled()
    })

    it('lists invalid rows with reasons', async () => {
      const user = userEvent.setup()
      render(<AllowlistManager allowlist={[]} onAdd={vi.fn()} onRemove={vi.fn()} saving={false} error={null} />)

      await user.upload(
        screen.getByLabelText(/import csv/i),
        csvFile(`label,address\nGood,${VALID_ADDRESS}\nBad,${INVALID_ADDRESS}\n`),
      )

      const invalid = await screen.findByRole('region', { name: /invalid rows/i })
      expect(within(invalid).getByText(/row 3/i)).toBeInTheDocument()
      expect(within(invalid).getByText(INVALID_ADDRESS)).toBeInTheDocument()
      expect(within(invalid).getByText(/valid stellar address/i)).toBeInTheDocument()
    })

    it('enforces the 50-entry limit', async () => {
      const user = userEvent.setup()
      render(<AllowlistManager allowlist={[]} onAdd={vi.fn()} onRemove={vi.fn()} saving={false} error={null} />)

      const rows = Array.from({ length: 51 }, (_, i) => `Label ${i},${makeAddress(i)}`)
      await user.upload(screen.getByLabelText(/import csv/i), csvFile(`label,address\n${rows.join('\n')}\n`))

      expect(await screen.findByText(/50-entry limit/i)).toBeInTheDocument()
    })

    it('flags duplicates against the existing allowlist and within the file', async () => {
      const user = userEvent.setup()
      render(
        <AllowlistManager
          allowlist={[{ destination: VALID_ADDRESS, category: 'Existing' }]}
          onAdd={vi.fn()}
          onRemove={vi.fn()}
          saving={false}
          error={null}
        />,
      )

      await user.upload(
        screen.getByLabelText(/import csv/i),
        csvFile(
          `label,address\nExisting,${VALID_ADDRESS}\nNew,${SECOND_ADDRESS}\nAgain,${SECOND_ADDRESS}\n`,
        ),
      )

      const invalid = await screen.findByRole('region', { name: /invalid rows/i })
      expect(within(invalid).getAllByText(/already approved|duplicate/i).length).toBeGreaterThanOrEqual(2)
    })
  })

  describe('search and sort', () => {
    const allowlist = [
      { destination: SECOND_ADDRESS, category: 'Zeta' },
      { destination: VALID_ADDRESS, category: 'Alpha' },
      { destination: THIRD_ADDRESS, category: 'Mid' },
    ]

    it('exposes accessible search and sort controls', () => {
      render(<AllowlistManager allowlist={allowlist} onAdd={vi.fn()} onRemove={vi.fn()} saving={false} error={null} />)

      expect(screen.getByRole('searchbox', { name: /search/i })).toBeInTheDocument()
      expect(screen.getByRole('combobox', { name: /sort/i })).toBeInTheDocument()
    })

    it('filters by label and by address', async () => {
      const user = userEvent.setup()
      render(<AllowlistManager allowlist={allowlist} onAdd={vi.fn()} onRemove={vi.fn()} saving={false} error={null} />)

      const search = screen.getByRole('searchbox', { name: /search/i })
      await user.type(search, 'Alpha')
      expect(screen.getByText('Alpha')).toBeInTheDocument()
      expect(screen.queryByText('Zeta')).not.toBeInTheDocument()

      await user.clear(search)
      await user.type(search, THIRD_ADDRESS)
      expect(screen.getByText('Mid')).toBeInTheDocument()
      expect(screen.queryByText('Alpha')).not.toBeInTheDocument()
    })

    it('changes the order of entries when sort changes', async () => {
      const user = userEvent.setup()
      render(<AllowlistManager allowlist={allowlist} onAdd={vi.fn()} onRemove={vi.fn()} saving={false} error={null} />)

      const sort = screen.getByRole('combobox', { name: /sort/i })
      await user.selectOptions(sort, 'label-asc')
      const ascending = screen.getAllByRole('listitem').map((item) => item.textContent)
      await user.selectOptions(sort, 'label-desc')
      const descending = screen.getAllByRole('listitem').map((item) => item.textContent)

      expect(ascending[0]).toContain('Alpha')
      expect(descending[0]).toContain('Zeta')
      expect(descending).toEqual([...ascending].reverse())
    })

    it('keeps the list container mounted while filtering to avoid layout shift', async () => {
      const user = userEvent.setup()
      render(<AllowlistManager allowlist={allowlist} onAdd={vi.fn()} onRemove={vi.fn()} saving={false} error={null} />)

      const list = screen.getByRole('list')
      await user.type(screen.getByRole('searchbox', { name: /search/i }), 'Alpha')
      expect(screen.getByRole('list')).toBe(list)
    })
  })
})
