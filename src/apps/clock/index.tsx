import { memo } from 'react';
import { ComingSoon } from '../ComingSoon';

function Clock() {
  return <ComingSoon id="clock" />;
}

export default memo(Clock);
