import { PipeTransform, Pipe } from '@angular/core';
import { ItemSelectionStatus } from './constants';

@Pipe({
    name: 'itemSelectionLabelValue',
    pure: true
})

export class ItemSelectionLabellingPipe implements PipeTransform {

    transform(args: any): any {
        return this.deriveLabel(args);
    }

    deriveLabel(isSelected: any) {

        var displayValue: string = ItemSelectionStatus.toBeselected;
        if (isSelected) {
            displayValue = ItemSelectionStatus.selected;
        }

        return displayValue;
    }
}