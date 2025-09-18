import { PipeTransform, Pipe } from '@angular/core';
import { CustomFieldTypes } from '../../../constants';

@Pipe({
    name: 'getGridDisplayValue',
    pure: true
})

export class GetItemBuilderGridDisplayValuePipe implements PipeTransform {

    transform(value: number, args: any): any {
        return this.deriveDisplayValue(value, args);
    }

    deriveDisplayValue(itemId: any, displayType: any) {

        var displayValue: string = "";
        if (displayType == 1) {
            displayValue = CustomFieldTypes[itemId];            
        }      

        return displayValue;
    }
}