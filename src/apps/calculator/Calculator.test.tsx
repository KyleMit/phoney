import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/renderApp';
import Calculator from './index';

const press = (...labels: string[]) => {
  for (const l of labels) fireEvent.click(screen.getByLabelText(l));
};
const expr = () => screen.getByTestId('calc-expr').textContent;

describe('Calculator', () => {
  it('evaluates with a live preview and records history', () => {
    const { phone } = renderApp(Calculator);
    press('1', '2', '+', '3');
    expect(expr()).toBe('12+3');
    expect(screen.getByTestId('calc-preview')).toHaveTextContent('15');
    press('=');
    expect(expr()).toBe('15');
    expect(screen.getByText('12+3 =')).toBeInTheDocument();
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    expect(JSON.parse(localStorage.getItem('phoney:calculator.history')!).d).toEqual([
      { expr: '12+3', res: '15' },
    ]);
  });

  it('buzzes on a rejected key and toasts on divide by zero', () => {
    const { phone } = renderApp(Calculator);
    press('×');
    expect(phone.sound).toHaveBeenLastCalledWith('error');
    press('8', '÷', '0', '=');
    expect(phone.toast).toHaveBeenCalledWith('Can’t divide by 0');
  });

  it('restores persisted history and recalls an entry', () => {
    localStorage.setItem(
      'phoney:calculator.history',
      JSON.stringify({ v: 1, d: [{ expr: '6×7', res: '42' }] }),
    );
    renderApp(Calculator);
    press('History');
    fireEvent.click(screen.getByText('= 42'));
    expect(expr()).toBe('42');
    expect(screen.queryByTestId('calc-history')).toBeNull();
  });

  it('switches to the length converter', () => {
    renderApp(Calculator);
    press('Length converter');
    expect(screen.getByText('Length')).toBeInTheDocument();
    expect(screen.getByText('0.3937007874')).toBeInTheDocument(); // 1 cm in inches
    press('C', '5');
    expect(screen.getByText('1.968503937')).toBeInTheDocument();
  });

  it('Back closes the history sheet before leaving the app', () => {
    const { pressBack } = renderApp(Calculator);
    press('History');
    expect(screen.getByTestId('calc-history')).toBeInTheDocument();
    expect(pressBack('calculator')).toBe(true);
    expect(screen.queryByTestId('calc-history')).toBeNull();
    expect(pressBack('calculator')).toBe(false);
  });
});
