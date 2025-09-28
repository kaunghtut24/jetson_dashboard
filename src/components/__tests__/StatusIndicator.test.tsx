import { render } from '@testing-library/react';
import React from 'react';
import { StatusIndicator } from '../StatusIndicator';

describe('StatusIndicator', () => {
  it('applies running styles', () => {
    const { getByRole } = render(<StatusIndicator status="running" />);
    const indicator = getByRole('presentation');
    expect(indicator).toHaveClass('bg-green-500');
  });

  it('applies stopped styles', () => {
    const { getByRole } = render(<StatusIndicator status="stopped" />);
    const indicator = getByRole('presentation');
    expect(indicator).toHaveClass('bg-red-500');
  });
});
