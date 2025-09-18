import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CustomBillingTemplateComponent } from './custom-billing-template.component';

describe('CustomBillingTemplateComponent', () => {
  let component: CustomBillingTemplateComponent;
  let fixture: ComponentFixture<CustomBillingTemplateComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [CustomBillingTemplateComponent]
    });
    fixture = TestBed.createComponent(CustomBillingTemplateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
