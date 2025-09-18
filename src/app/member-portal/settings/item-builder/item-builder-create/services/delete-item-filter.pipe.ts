import { PipeTransform, Pipe } from '@angular/core';
import * as _ from 'underscore';

@Pipe({
    name: 'deleteItemFilter',
    pure: true
})

export class DeletedItemFilterPipe implements PipeTransform {

    transform(value: number, args: any): any {
        return this.filterDeletedItems(value);
    }

    filterDeletedItems(value: any) {
        var filteredItems = _.filter(value, function (item) {
            return item.isDeleted != true;
        });

        return filteredItems;
    }
}