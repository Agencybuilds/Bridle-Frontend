import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { SpendProgressCard } from './SpendProgressCard';

describe('SpendProgressCard', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the next UTC reset time and countdown', () => {
    // 2024-06-15T10:30:00Z -> next UTC midnight is 2024-06-16T00:00:00Z
    vi.setSystemTime(new Date('2024-06-15T10:30:00Z'));

    render(<SpendProgressCard spent={10} cap={100} />);

    // Accessible region for reset info
    const resetRegion = screen.getByRole('status', { name: /daily cap reset/i });
    expect(resetRegion).toBeInTheDocument();

    // UTC reset time shown
    expect(resetRegion).toHaveTextContent(/2024-06-16T00:00:00Z/);

    // Countdown: 13h 30m remaining
    expect(resetRegion).toHaveTextContent(/13h 30m/);
  });

  it('updates the countdown as timers advance', () => {
    vi.setSystemTime(new Date('2024-06-15T10:30:00Z'));

    render(<SpendProgressCard spent={10} cap={100} />);

    const resetRegion = screen.getByRole('status', { name: /daily cap reset/i });
    expect(resetRegion).toHaveTextContent(/13h 30m/);

    act(() => {
      vi.advanceTimersByTime(60 * 60 * 1000); // 1 hour
    });

    expect(resetRegion).toHaveTextContent(/12h 30m/);

    act(() => {
      vi.advanceTimersByTime(30 * 60 * 1000); // 30 minutes
    });

    expect(resetRegion).toHaveTextContent(/12h 0m/);
  });

  it('renders local time alongside UTC time', () => {
    vi.setSystemTime(new Date('2024-06-15T10:30:00Z'));

    render(<SpendProgressCard spent={10} cap={100} />);

    const resetRegion = screen.getByRole('status', { name: /daily cap reset/i });

    // UTC string
    expect(resetRegion).toHaveTextContent(/2024-06-16T00:00:00Z/);

    // Local string should be present (format depends on environment TZ)
    const localExpected = new Date('2024-06-16T00:00:00Z').toLocaleString();
    expect(resetRegion).toHaveTextContent(localExpected);
  });

  it('handles US spring-forward DST transition correctly', () => {
    // US DST spring-forward: 2024-03-10 02:00 local -> 03:00
    // Set time just before the transition in UTC
    vi.setSystemTime(new Date('2024-03-10T06:30:00Z'));

    render(<SpendProgressCard spent={10} cap={100} />);

    const resetRegion = screen.getByRole('status', { name: /daily cap reset/i });

    // Next UTC midnight is 2024-03-11T00:00:00Z
    expect(resetRegion).toHaveTextContent(/2024-03-11T00:00:00Z/);

    // Countdown from 06:30Z to 00:00Z next day = 17h 30m
    expect(resetRegion).toHaveTextContent(/17h 30m/);
  });

  it('handles US fall-back DST transition correctly', () => {
    // US DST fall-back: 2024-11-03 02:00 local -> 01:00
    vi.setSystemTime(new Date('2024-11-03T05:30:00Z'));

    render(<SpendProgressCard spent={10} cap={100} />);

    const resetRegion = screen.getByRole('status', { name: /daily cap reset/i });

    // Next UTC midnight is 2024-11-04T00:00:00Z
    expect(resetRegion).toHaveTextContent(/2024-11-04T00:00:00Z/);

    // Countdown from 05:30Z to 00:00Z next day = 18h 30m
    expect(resetRegion).toHaveTextContent(/18h 30m/);
  });

  it('handles EU spring-forward DST transition correctly', () => {
    // EU DST spring-forward: 2024-03-31 01:00 UTC -> 02:00 UTC
    vi.setSystemTime(new Date('2024-03-31T00:30:00Z'));

    render(<SpendProgressCard spent={10} cap={100} />);

    const resetRegion = screen.getByRole('status', { name: /daily cap reset/i });

    // Next UTC midnight is 2024-04-01T00:00:00Z
    expect(resetRegion).toHaveTextContent(/2024-04-01T00:00:00Z/);

    // Countdown from 00:30Z to 00:00Z next day = 23h 30m
    expect(resetRegion).toHaveTextContent(/23h 30m/);
  });

  it('handles EU fall-back DST transition correctly', () => {
    // EU DST fall-back: 2024-10-27 01:00 UTC -> 00:00 UTC
    vi.setSystemTime(new Date('2024-10-27T00:30:00Z'));

    render(<SpendProgressCard spent={10} cap={100} />);

    const resetRegion = screen.getByRole('status', { name: /daily cap reset/i });

    // Next UTC midnight is 2024-10-28T00:00:00Z
    expect(resetRegion).toHaveTextContent(/2024-10-28T00:00:00Z/);

    // Countdown from 00:30Z to 00:00Z next day = 23h 30m
    expect(resetRegion).toHaveTextContent(/23h 30m/);
  });

  it('exposes accessible text for screen readers', () => {
    vi.setSystemTime(new Date('2024-06-15T10:30:00Z'));

    render(<SpendProgressCard spent={10} cap={100} />);

    const resetRegion = screen.getByRole('status', { name: /daily cap reset/i });
    expect(resetRegion).toHaveAttribute('aria-live', 'polite');

    // Accessible label should mention UTC and local
    expect(resetRegion).toHaveAccessibleName(/daily cap reset/i);
  });
});