import { getBackGroundColor, getTextColor } from '../../utils/color';
import PlayerHead from '../../utils/PlayerHead';
import { toTimeString } from '../../utils/time';
import { PrettyEventDto } from '../dto/prettyevent.dto';
import DetailStyle from './Detail.module.css';
import * as React from 'react';

type Props = { event: PrettyEventDto };
const Detail: React.FunctionComponent<Props> = ({ event }) => (
  <div
    className={DetailStyle.event}
    style={{
      color: getTextColor(event.color),
      backgroundColor: getBackGroundColor(event.color),
    }}
  >
    <p className={DetailStyle.timer}>{toTimeString(event.timer)}</p>
    {event.morceaux.map((morceau, i) =>
      typeof morceau === 'number' ? (
        <PlayerHead
          key={i}
          uuid={event.players[morceau].uuid}
          name={event.players[morceau].name}
        />
      ) : (
        <div key={i} className={DetailStyle.text}>
          {morceau}
        </div>
      ),
    )}
  </div>
);

export default Detail;
