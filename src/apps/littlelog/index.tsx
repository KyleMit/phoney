import { memo } from 'react';
import { ComingSoon } from '../ComingSoon';

function LittleLog() {
  return <ComingSoon id="littlelog" />;
}

export default memo(LittleLog);
