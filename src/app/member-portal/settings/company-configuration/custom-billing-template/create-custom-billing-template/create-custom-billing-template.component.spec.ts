import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreateCustomBillingTemplateComponent } from './create-custom-billing-template.component';

describe('CreateCustomBillingTemplateComponent', () => {
  let component: CreateCustomBillingTemplateComponent;
  let fixture: ComponentFixture<CreateCustomBillingTemplateComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [CreateCustomBillingTemplateComponent]
    });
    fixture = TestBed.createComponent(CreateCustomBillingTemplateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
