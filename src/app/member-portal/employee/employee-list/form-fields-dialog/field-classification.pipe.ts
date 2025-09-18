import { PipeTransform, Pipe } from '@angular/core';
import { FieldClassificationLabels } from './constants';

@Pipe({
    name: 'getFieldClassificationLabel',
    pure: true
})

export class GetFieldClassificationLabelPipe implements PipeTransform {

    transform(value: boolean): string {
        return this.deriveFieldClassificationLabel(value);
    }

    deriveFieldClassificationLabel(value: boolean) {
        if (value) {
            return FieldClassificationLabels.dynamic;
        }
        else {
            return FieldClassificationLabels.static;
        }
    }
}