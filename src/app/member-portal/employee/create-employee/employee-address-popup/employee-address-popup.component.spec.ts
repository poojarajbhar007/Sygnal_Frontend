import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeAddressPopupComponent } from './employee-address-popup.component';

describe('EmployeeAddressPopupComponent', () => {
  let component: EmployeeAddressPopupComponent;
  let fixture: ComponentFixture<EmployeeAddressPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ EmployeeAddressPopupComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(EmployeeAddressPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
