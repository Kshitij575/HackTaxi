import React, { useEffect, useState } from 'react';
import MapLeaflet from './MapLeaflet';
import { straightLineRoute } from '../services/routing';

const BookingReplay = ({ ride, drivers }) => {
  const [progress, setProgress] = useState(0);
  const [play, setPlay] = useState(false);
  const [fakeDriver, setFakeDriver] = useState(null);
  const [route, setRoute] = useState([]);

  useEffect(() => {
    if (!ride) return;
    const origin = { lat: ride.origin_lat, lng: ride.origin_lng };
    const dest = { lat: ride.dest_lat, lng: ride.dest_lng };
    const routePoints = straightLineRoute({ origin, destination: dest, steps: 40 });
    setRoute(routePoints);
    setProgress(0);
    setFakeDriver(origin);
  }, [ride]);

  useEffect(() => {
    if (!play || route.length === 0) return;
    const id = setInterval(() => {
      setProgress((p) => {
        const next = p + 1;
        if (next >= route.length) {
          setPlay(false);
          return route.length - 1;
        }
        setFakeDriver(route[next]);
        return next;
      });
    }, 300);
    return () => clearInterval(id);
  }, [play, route]);

  if (!ride) {
    return (
      <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-700 text-xs">
        Select a completed ride to replay.
      </div>
    );
  }

  const origin = { lat: ride.origin_lat, lng: ride.origin_lng };
  const destination = { lat: ride.dest_lat, lng: ride.dest_lng };

  return (
    <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-700 text-xs space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">Booking Replay</h3>
        <button
          className="px-3 py-1 rounded-md bg-amber-500 text-black text-xs"
          onClick={() => {
            setProgress(0);
            setPlay(true);
            if (route[0]) setFakeDriver(route[0]);
          }}
        >
          Play
        </button>
      </div>
      <div className="h-52">
        <MapLeaflet
          origin={origin}
          destination={destination}
          drivers={[
            ...drivers,
            ...(fakeDriver ? [{ _id: 'replay', lat: fakeDriver.lat, lng: fakeDriver.lng }] : [])
          ]}
          routePoints={route}
        />
      </div>
    </div>
  );
};

export default BookingReplay;
