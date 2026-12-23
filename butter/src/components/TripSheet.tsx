import React from 'react';
import { Modal } from 'react-native';
import { Trip } from '../db/queries';
import TripForm from './TripForm';

export type TripSheetRequest = { editing: Trip | null; focusRate?: boolean };

type Props = {
  request: TripSheetRequest | null; // null = hidden
  onClose: (tripId: string | null) => void;
};

/** The trip form as its own sheet (Stats, and the launch reminder). */
export default function TripSheet({ request, onClose }: Props) {
  return (
    <Modal visible={request !== null} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => onClose(null)}>
      {request && <TripForm editing={request.editing} focusRate={request.focusRate} onDone={onClose} />}
    </Modal>
  );
}
