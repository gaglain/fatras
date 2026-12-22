import { describe, it, expect } from 'vitest';
import { withShow } from './contactShow';

describe('spectacle choisi dans le formulaire de contact', () => {
  it('ajoute le spectacle au sujet et au message', () => {
    expect(withShow('A corps perdus', 'Demande de date', 'Bonjour')).toEqual({
      subject: '[A corps perdus] Demande de date',
      message: 'Spectacle souhaité : A corps perdus\n\nBonjour',
    });
  });
  it('ne change rien sans spectacle choisi', () => {
    expect(withShow(undefined, 'Presse', 'Bonjour')).toEqual({ subject: 'Presse', message: 'Bonjour' });
  });
});
