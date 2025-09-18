
export enum FilterFieldDataType{
    string,
    date,
    dateTime,
    preDefined
}

export interface FilterField {  
    name: string;
    translation?: string;
    dataType: FilterFieldDataType;
    sourcedColumn?: string;
    searchOnly?: boolean;
}

export interface Filter {
    viewName: String;
    filterFields: FilterField[];
}