export const RequestType = {
    all: 'All',
    accountInformation: 'AccountInfo',
    clientIformation: 'ClientInfo',
    emergencyContactInformation: 'EmergencyContact',
    householdInformation: 'HouseholdInfo',
    socialNeeds: 'SocialNeeds',
    medicalNeeds: 'MedicalNeeds',
    paymentInformation: 'PaymentInfo'
}

export const DataMappingWithRequestType = {
    ClientInfo: 'clientDetails',
    AccountInfo: 'accountDetails',
    EmergencyContact: 'emergencyContactDetails',
    HouseholdInfo: 'householdDetails',
    SocialNeeds: 'socialNeeds',
    MedicalNeeds: 'medicalNeeds'
}

export const DocumentTypes = {
    carePlan: 1,
    gp: 2,
    other: 3
}


export const UploadFileRestrictions = {
    fileType: ["doc", "docx", "pdf", "txt", "jpg", "jpeg", "png", "ppt", "pptx", "csv", "xls", "xlsx"]
};

export const LogoFileRestrictions = {
    fileType: ['.jpg', '.jpeg', '.png'],
    maxFileSize: 2000000
};
