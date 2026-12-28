import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { HeaderWithInfo } from './InfoTip';

describe('InfoTip', () => {
  it('shows its text on hover outside the scrolling table, and hides it when the mouse leaves', () => {
    render(
      <div style={{ overflow: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th><HeaderWithInfo label="Events" info="Events that carried this facility ID." /></th>
            </tr>
          </thead>
        </table>
      </div>,
    );
    const icon = screen.getByRole('button', { name: 'Events that carried this facility ID.' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    fireEvent.mouseEnter(icon);
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('Events that carried this facility ID.');
    // Drawn on the page body, so no scrolling or clipping container can hide it
    expect(tooltip.parentElement).toBe(document.body);

    fireEvent.mouseLeave(icon);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('also shows on keyboard focus', () => {
    render(<HeaderWithInfo label="Rank" info="Position by the measure chosen above." />);
    fireEvent.focus(screen.getByRole('button', { name: 'Position by the measure chosen above.' }));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Position by the measure chosen above.');
  });
});
