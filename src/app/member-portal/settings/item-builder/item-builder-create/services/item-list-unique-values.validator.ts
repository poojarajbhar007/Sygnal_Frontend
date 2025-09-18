import * as _ from 'underscore';

export class ItemListUniqueValidator {

    public static isListUnique(formData: any, itemList: any[], controlPrefix: string, propertyName: string): boolean {

        var controlValues = formData;

        var detailsList = [];
        var validDataList = itemList?.filter(f => !f.isDeleted);
        _.each(validDataList, function (item, i) {
            var value = controlValues[controlPrefix + item[propertyName]];
            detailsList.push(value);
        }, this);

        var uniqueInputs = _.uniq(detailsList);

        var isUnique = uniqueInputs.length < detailsList.length ? false : true;
        return isUnique;
    }

    public static isItemUnique(fieldValue: string, dataList: any[], filterProperty: string, itemId: any, isNewItemEdit: boolean): boolean {

        var filteredData = null;

        if (itemId) {
            filteredData = _.filter(dataList, function (item) {
                return item[filterProperty] === fieldValue && !item.isDeleted && item['id'] != itemId;
            });
        }
        else {
            filteredData = _.filter(dataList, function (item) {
                return item[filterProperty] === fieldValue && !item.isDeleted;
            });
            if (isNewItemEdit) 
                return filteredData.length > 1 ? false : true;
            else 
                return filteredData.length > 0 ? false : true;
        }            
        return filteredData.length > 0 ? false : true;
    }
}