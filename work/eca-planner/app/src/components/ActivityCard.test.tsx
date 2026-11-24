import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Activity } from '../types';
import { ActivityCard } from './ActivityCard';

const activity: Activity = {
  key: 'art', id: 'art', sourceRow: 1, campus: 'chaofah', title: 'Art club', section: '', group: '',
  kind: 'headstart', quotaBased: true, feeThb: 0, teacher: 'Teacher', location: 'Art room',
  capacityMin: 2, capacityMax: 12, grades: ['year-3'],
  sessions: [{ day: 'monday', start: '15:30', end: '16:20', startMinutes: 930, endMinutes: 980 }],
  offCampus: false, invitationOnly: false, selectable: true, dataNote: null,
};

describe('ActivityCard conflicts', () => {
  it('marks a conflict without disabling its selection action', () => {
    const onToggle = vi.fn();
    const { container } = render(
      <ActivityCard activity={activity} locale="en" selected={false} conflicted price={0} onToggle={onToggle} />,
    );

    expect(container.querySelector('.activity-card')).toHaveClass('is-conflicting');
    expect(screen.getByText('Schedule conflict')).toBeInTheDocument();
    const button = screen.getByRole('button', { name: 'Choose activities' });
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(onToggle).toHaveBeenCalledOnce();
  });
});
