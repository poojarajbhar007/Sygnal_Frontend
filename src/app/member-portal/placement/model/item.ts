import { ItemSecondaryFields } from './item-secondary';
import { ItemType } from './item-type';

export class Item {
    itemId: number;
    itemName: string;
    isSelected: boolean;
    placementHeaderId: number;
    secondaryList: ItemSecondaryFields[];
    btnLabel: string;
    success: boolean;
    placementItemViewId: number;
    itemStatus: string;
    itemType: ItemType;
}