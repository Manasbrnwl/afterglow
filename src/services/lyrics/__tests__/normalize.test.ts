import { trackKey } from '../normalize';

describe('trackKey', () => {
  it('ignores case, punctuation and accents', () => {
    expect(trackKey('Café  Nights!', 'The Bänd')).toBe(trackKey('cafe nights', 'the band'));
  });
  it('drops bracketed suffixes and feat credits', () => {
    expect(trackKey('Song (Remastered 2011) feat. Someone', 'Artist')).toBe(
      trackKey('Song', 'Artist'),
    );
  });
  it('uses the primary artist only', () => {
    expect(trackKey('Song', 'Artist A, Artist B')).toBe(trackKey('Song', 'Artist A'));
  });
  it('works without an artist', () => {
    expect(trackKey('Only Title', null)).toBe('only title');
  });
});
