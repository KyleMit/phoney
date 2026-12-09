import { memo } from 'react';
import { ComingSoon } from '../ComingSoon';

function Chatter() {
  return <ComingSoon id="chatter" />;
}

export default memo(Chatter);
