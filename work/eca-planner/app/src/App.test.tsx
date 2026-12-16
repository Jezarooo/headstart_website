import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('scrollTo', vi.fn());
  vi.stubGlobal('crypto', { randomUUID: () => 'child-1' });
});

describe('app flow', () => {
  it('shows the thank-you link in both the header and footer', () => {
    render(<App />);
    const links = screen.getAllByRole('link', { name: 'Say thanks' });
    expect(links).toHaveLength(2);
    links.forEach((link) => expect(link).toHaveAttribute('href', 'https://www.buymeacoffee.com/damuraiz'));
  });

  it('creates a child and opens the eligible activity planner', () => {
    render(<App />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Add child' })[0]);
    fireEvent.change(screen.getByLabelText('Name or nickname (optional)'), { target: { value: 'Kira' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('heading', { name: 'Kira' })).toBeInTheDocument();
    expect(screen.getByText(/Chaofah City · Year 1/)).toBeInTheDocument();
    expect(screen.getAllByText('Monday').length).toBeGreaterThan(0);
  });

  it('switches the entire shell to German and keeps the choice locally', () => {
    const { container } = render(<App />);
    expect(container.querySelector('.language-flag')).toHaveTextContent('🇬🇧');
    fireEvent.change(screen.getByRole('combobox', { name: 'Language' }), { target: { value: 'de' } });
    expect(screen.getAllByText('Kind hinzufügen').length).toBeGreaterThan(0);
    expect(container.querySelector('.language-flag')).toHaveTextContent('🇩🇪');
    expect(localStorage.getItem('headstart-eca-picker:v2')).toContain('"locale":"de"');
  });

  it('lists other-world languages after the primary languages and applies their icons', () => {
    const { container } = render(<App />);
    const selector = screen.getByRole('combobox', { name: 'Language' });
    expect(selector.querySelectorAll('option')).toHaveLength(12);
    expect(selector.querySelector('optgroup')?.label).toBe('Other worlds');
    expect(Array.from(selector.querySelectorAll('option')).slice(-5).map((option) => option.textContent)).toEqual([
      'tlhIngan Hol', 'Quenya', 'Pirate English', 'Latina', 'High Valyrian',
    ]);

    fireEvent.change(selector, { target: { value: 'pirate' } });
    expect(screen.getByRole('heading', { name: 'ECA Treasure Map' })).toBeInTheDocument();
    expect(container.querySelector('.language-flag')).toHaveTextContent('🏴‍☠️');
  });

  it('shows the aggregated catalogue update once to a returning family', () => {
    localStorage.setItem('headstart-eca-picker:v1', JSON.stringify({
      version: 1,
      locale: 'en',
      activeChildId: 'kid',
      children: [{ id: 'kid', campus: 'chaofah', grade: 'year-7', nickname: 'Kira', specialPrograms: [], selectedActivityIds: [] }],
    }));
    render(<App />);
    expect(screen.getByRole('heading', { name: 'The school updated the ECA catalogue' })).toBeInTheDocument();
    expect(screen.getByText(/4 activities added, 0 returned, 2 no longer listed and 29 updated/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
    expect(screen.queryByRole('heading', { name: 'The school updated the ECA catalogue' })).not.toBeInTheDocument();
    expect(localStorage.getItem('headstart-eca-picker:v2')).toMatch(/"announcementRevisionSeen":"[a-f0-9]{64}"/);
  });

  it('keeps a retired saved choice visible for review and excludes it from the active plan', () => {
    localStorage.setItem('headstart-eca-picker:v1', JSON.stringify({
      version: 1,
      locale: 'en',
      activeChildId: 'kid',
      children: [{
        id: 'kid', campus: 'chaofah', grade: 'year-7', nickname: 'Kira', specialPrograms: [], selectedActivityIds: ['chaofah:130673EB'],
      }],
    }));
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Review family summary' }));
    expect(screen.getByText('PISAC_Volleyball: Years 7 to 9')).toBeInTheDocument();
    expect(screen.getByText('No longer listed by the school')).toBeInTheDocument();
    expect(container.querySelector('.family-total strong')).toHaveTextContent('0');
    fireEvent.click(screen.getByRole('button', { name: 'Remove from plan' }));
    expect(screen.queryByText('PISAC_Volleyball: Years 7 to 9')).not.toBeInTheDocument();
  });

  it('keeps an eligible restored VAPP choice active until the family reviews it', () => {
    localStorage.setItem('headstart-eca-picker:v1', JSON.stringify({
      version: 1,
      locale: 'en',
      activeChildId: 'kid',
      children: [{
        id: 'kid', campus: 'chaofah', grade: 'year-7', nickname: 'Kira', specialPrograms: ['vapp'], selectedActivityIds: ['chaofah:1094666D'],
      }],
    }));
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Review family summary' }));
    expect(screen.getAllByText('Drama VAPP Theatre Play: Years 7 to13').length).toBeGreaterThan(0);
    expect(screen.getByText('Listed by the school again; please review the updated activity')).toBeInTheDocument();
    expect(screen.getByText(/Programme type or included allowance changed/)).toBeInTheDocument();
    expect(container.querySelector('.family-total strong')).toHaveTextContent('0');
    fireEvent.click(screen.getByRole('button', { name: 'Changes reviewed' }));
    expect(screen.queryByText('Listed by the school again; please review the updated activity')).not.toBeInTheDocument();
    expect(screen.getByText('Drama VAPP Theatre Play: Years 7 to13')).toBeInTheDocument();
  });

  it('retains but excludes a restored VAPP choice when VAPP is not assigned', () => {
    localStorage.setItem('headstart-eca-picker:v1', JSON.stringify({
      version: 1,
      locale: 'en',
      activeChildId: 'kid',
      children: [{
        id: 'kid', campus: 'chaofah', grade: 'year-7', nickname: 'Kira', specialPrograms: [], selectedActivityIds: ['chaofah:1094666D'],
      }],
    }));
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Review family summary' }));
    expect(screen.getByText('Listed by the school again; please review the updated activity')).toBeInTheDocument();
    expect(screen.getByText(/No longer listed for this class/)).toBeInTheDocument();
    expect(container.querySelector('.family-total strong')).toHaveTextContent('0');
    expect(localStorage.getItem('headstart-eca-picker:v2')).toContain('chaofah:1094666D');
  });
});
