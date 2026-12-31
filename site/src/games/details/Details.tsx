import { Divider, Pagination } from '@mui/material';
import { GameDto } from '../dto/game.dto';
import Detail from './Detail';
import DetailsStyle from './Details.module.css';
import * as React from 'react';

type Props = { game: GameDto };
const itemsPerPage = 6;

const Details: React.FunctionComponent<Props> = ({ game }) => {
  const [page, setPage] = React.useState(1);
  const pageCount = Math.ceil(game.prettyEvents.length / itemsPerPage);
  const itemOffset = (page - 1) * itemsPerPage;

  return (
    <div className={DetailsStyle.events}>
      <Divider>
        <p className={DetailsStyle.game_title}>
          {game.name} - {game.winnerCamp} -{' '}
          {new Date(game.date).toLocaleString('fr-FR')}
        </p>
      </Divider>
      {pageCount > 0 && (
        <Pagination
          count={pageCount}
          page={page}
          onChange={(_event, page) => setPage(page)}
          className={DetailsStyle.pagination}
        />
      )}
      <div>
        {game.prettyEvents
          .slice(itemOffset, itemOffset + itemsPerPage)
          .map((event) => (
            <Detail key={event.id} event={event} />
          ))}
      </div>
    </div>
  );
};

export default Details;
