import type { Destination } from '@/types';
import { Carousel } from '@/components/ui/Carousel';
import { DestinationCard } from '@/components/trip/DestinationCard';

interface PopularDestinationsProps {
  destinations: Destination[];
  onSelect: (destination: Destination) => void;
}

export function PopularDestinations({ destinations, onSelect }: PopularDestinationsProps) {
  return (
    <Carousel ariaLabel="Popular destinations" itemClassName="w-[280px] sm:w-[320px]">
      {destinations.map((destination) => (
        <DestinationCard key={destination.id} destination={destination} onSelect={onSelect} />
      ))}
    </Carousel>
  );
}
